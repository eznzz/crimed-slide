// Experimental streaming renderer. Reuse the exact pressure model tested by CI.
#define main sr20det_pressure_probe_main
#include "sr20det-probe.cpp"
#undef main
#include <new>
#include <cstdint>

namespace {
// Damped acoustic modes: quarter-wave pipe approximation, not measured SR20 geometry.
struct Resonator {
    double y1=0,y2=0,a=0,b=0,g=0;
    void configure(double hz,double q,double rate){
        const double radius=std::exp(-pi*hz/(q*rate));
        a=2*radius*std::cos(2*pi*hz/rate); b=-radius*radius;
        g=(1-radius)*std::sqrt(std::max(0.0,1+b*b-2*(-b)*std::cos(4*pi*hz/rate)));
    }
    double step(double x){
        const double y=g*x+a*y1+b*y2;
        y2=y1;y1=y;return y;
    }
};
struct Renderer {
    Engine engine;
    double rate, rpm=850, load=0.2, dc=0, lp=0;
    Resonator pipe,mid,upper,rasp,intakeMode,mechanicalMode;
    double exhaustBody=0, pulseBody=0;
    double mechanicalPhase=0,mechanicalNoise=0;
    double limiterClock=0;bool limiter=false;
    double stems[3]={};
    uint32_t rng=0x5a17c9e3u;
    double turboPhase=0,shaft=0,noiseSlow=0,noiseFast=0,relief=0,lastBoost=0,lastLoad=.2;
    double delay[1024]={};
    double tail[2048]={},tailLP=0,tailDC=0;
    unsigned tailCursor=0;double tailDelay=1,tailRound=1;
    double tailRead(double delaySamples) const {
        const unsigned d=static_cast<unsigned>(delaySamples);
        const double f=delaySamples-d;
        return tail[(tailCursor+2048-d)%2048]*(1-f)+tail[(tailCursor+2047-d)%2048]*f;
    }
    double runners[4][256]={},runnerDC[4]={};
    int runnerDelay[4]={};
    unsigned runnerCursor=0;
    unsigned cursor=0;
    int echo=1;
    explicit Renderer(double sampleRate):rate(sampleRate){
        // Effective pipe lengths 1.65 m, 0.62 m, 0.25 m; hot gas c=440 m/s.
        pipe.configure(440.0/(4*1.65),2.0,rate);
        mid.configure(440.0/(4*.62),2.8,rate);
        upper.configure(440.0/(4*.25),2.0,rate);
        rasp.configure(920,1.3,rate);
        intakeMode.configure(310,1.8,rate);
        mechanicalMode.configure(1850,2.2,rate);
        const double lengths[4]={.36,.41,.39,.45};
        for(int i=0;i<4;i++)runnerDelay[i]=std::clamp(int(lengths[i]/440*rate+.5),1,255);
        echo=std::clamp(int(2*.62/440*rate),1,1023);
        tailDelay=std::clamp(int(2.4/440*rate+.5),1,1023);
        tailRound=2*tailDelay;
    }
    float step(double targetRpm,double targetLoad,double cut) {
        const double dt=1/rate;
        const double smooth=dt/(0.025+dt);
        rpm+=(targetRpm-rpm)*smooth;
        load+=(targetLoad-load)*smooth;
        // Cycle ignition at the acoustic redline instead of a continuous mute.
        if(targetLoad>.65&&targetRpm>=7450)limiter=true;
        else if(targetRpm<7350||targetLoad<.45){limiter=false;limiterClock=0;}
        if(limiter)limiterClock=std::fmod(limiterClock+dt,.085);
        const bool limiterCut=limiter&&limiterClock<.032;
        const double ignition=(limiterCut || (cut>.5&&!limiter) || (targetLoad<.015 && rpm>1800))?0.0:1.0;
        const double pressure=engine.step(rpm,load,dt,ignition);
        // Remove static pressure, then apply provisional radiation bandwidth.
        dc+=(pressure-dc)*(dt/(0.035+dt));
        lp+=(pressure-dc-lp)*(dt/(0.00006+dt));
        const double x=lp/18000.0;
        const double reflected=delay[(cursor+1024-echo)%1024];
        delay[cursor]=x;cursor=(cursor+1)%1024;
        double runnerMix=0;
        for(int i=0;i<4;i++){
            const double p=engine.exhaustPulse[i];
            runnerDC[i]+=(p-runnerDC[i])*dt/(.025+dt);
            runners[i][runnerCursor]=(p-runnerDC[i])/180000.0;
            runnerMix+=runners[i][(runnerCursor+256-runnerDelay[i])%256];
        }
        runnerCursor=(runnerCursor+1)%256;
        // Feed a lossy exhaust transmission line from collector and individual runners.
        const double inlet=.65*x-.14*reflected+.35*runnerMix;
        // Temperature-dependent propagation with fractional delay to avoid zipper noise.
        const double soundSpeed=std::sqrt(1.34*287.0*engine.exhaustTemperature);
        tailDelay+=(std::clamp(2.4*rate/soundSpeed,1.0,1022.0)-tailDelay)*dt/(.15+dt);
        tailRound=2*tailDelay;
        const double returning=tailRead(tailRound);
        tailLP+=(returning-tailLP)*dt/(.00024+dt);
        tail[tailCursor]=inlet-.32*tailLP;
        const double outlet=tailRead(tailDelay);
        tailCursor=(tailCursor+1)%2048;
        tailDC+=(outlet-tailDC)*dt/(.045+dt);
        const double wave=outlet-tailDC;
        // Load-dependent pulse shaping and broad exhaust rasp, without an independent tone.
        exhaustBody+=(wave-exhaustBody)*dt/(.00038+dt);
        const double edge=wave-exhaustBody;
        const double drive=.85+.65*load;
        const double shaped=std::tanh(drive*wave)/drive;
        // Radiation from the faster runner pressure edges restores broadband firing detail.
        pulseBody+=(runnerMix-pulseBody)*dt/(.00065+dt);
        const double pulseEdge=runnerMix-pulseBody;
        const double radiation=std::tanh(pulseEdge*2.0)*(.12+.28*load);
        const double idleWeight=std::clamp((1800-rpm)/950.0,0.0,1.0);
        const double exhaust=(.68*shaped+.22*pipe.step(wave)+.24*mid.step(wave)+(.10+.14*load)*upper.step(wave)+load*(.28*edge+.18*rasp.step(edge))+1.35*radiation)*(.85+.85*load+1.8*idleWeight);
        // Deterministic turbulence, compressor tonal component and lift-off relief.
        rng^=rng<<13; rng^=rng>>17; rng^=rng<<5;
        const double noise=double(rng)/2147483648.0-1.0;
        noiseSlow+=(noise-noiseSlow)*dt/(.00045+dt);
        noiseFast+=(noise-noiseFast)*dt/(.000035+dt);
        const double air=noiseFast-noiseSlow;
        const double targetShaft=std::clamp(engine.boost/.65,0.0,1.0);
        shaft+=(targetShaft-shaft)*dt/(.18+dt);
        turboPhase=std::fmod(turboPhase+2*pi*(900+4400*shaft)*dt,2*pi);
        if(lastLoad>.45 && targetLoad<.2 && lastBoost>.12)
            relief=std::max(relief,lastBoost);
        relief*=std::exp(-dt/.12);
        lastLoad=targetLoad;lastBoost=engine.boost;
        const double turbo=.012*shaft*shaft*(std::sin(turboPhase)+.10*std::sin(2*turboPhase))+.001*shaft*air;
        const double intake=.035*load*intakeMode.step(wave)+.0015*load*air;
        const double blowoff=.018*relief*air;
        // Camshaft/crankshaft orders and valve-train radiation, provisional levels.
        mechanicalPhase=std::fmod(mechanicalPhase+2*pi*rpm/120*dt,2*pi);
        const double valveTick=std::pow(std::max(0.0,std::cos(8*mechanicalPhase)),12);
        mechanicalNoise+=(noise-mechanicalNoise)*dt/(.00018+dt);
        const double mechanical=(.004+.012*idleWeight)*std::sin(2*mechanicalPhase)
            +.003*std::sin(4*mechanicalPhase)
            +(.008+.012*rpm/8000)*mechanicalMode.step(valveTick-.112)
            +.0008*(noise-mechanicalNoise)*rpm/8000;
        stems[0]=exhaust;stems[1]=turbo+intake+blowoff;stems[2]=mechanical;
        const double acoustic=stems[0]+stems[1]+stems[2];
        return static_cast<float>(std::tanh(acoustic)*0.8);
    }
};
}
extern "C" {
Renderer* sr20_create(double rate) {
    if(!std::isfinite(rate)||rate<32000||rate>96000) return nullptr;
    return new(std::nothrow) Renderer(rate);
}
void sr20_destroy(Renderer* r){delete r;}
int sr20_render_control(Renderer* r,float* out,int frames,double rpm,double load,double cut){
    if(!r||!out||frames<1||frames>4096||!std::isfinite(rpm)||!std::isfinite(load)||!std::isfinite(cut)) return 0;
    rpm=std::clamp(rpm,650.0,8000.0);
    load=std::clamp(load,0.0,1.0);
    for(int i=0;i<frames;++i){
        out[i]=r->step(rpm,load,cut);
        if(!std::isfinite(out[i])) {
            std::fill(out,out+frames,0.0f);
            return 0;
        }
    }
    return frames;
}
int sr20_render_stems(Renderer* r,float* out,int frames,double rpm,double load,double cut){
    if(!r||!out||frames<1||frames>4096||!std::isfinite(rpm)||!std::isfinite(load)||!std::isfinite(cut))return 0;
    rpm=std::clamp(rpm,650.0,8000.0);load=std::clamp(load,0.0,1.0);
    for(int i=0;i<frames;i++){
        const float mix=r->step(rpm,load,cut);
        if(!std::isfinite(mix)){std::fill(out,out+4*frames,0.0f);return 0;}
        out[i]=mix;
        for(int j=0;j<3;j++)out[(j+1)*frames+i]=static_cast<float>(.8*std::tanh(r->stems[j]));
    }
    return frames;
}
int sr20_render(Renderer* r,float* out,int frames,double rpm,double load){
    return sr20_render_control(r,out,frames,rpm,load,0);
}
}
