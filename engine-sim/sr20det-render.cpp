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
    Resonator pipe,mid,upper,intakeMode,mechanicalMode,metalLow,metalHigh;
    double mechanicalPhase=0,mechanicalNoise=0;
    double radiationFast=0,radiationSlow=0,cycleBody=0;
    Resonator idleSecond,idleThird,idleFourth;
    double idleTunedRpm=0;
    double acousticHistory[2048]={};unsigned acousticCursor=0;int reflectionA=1,reflectionB=1,reflectionC=1;
    Resonator body, chest, shell, edge;
    double runnerTone[4]={}, pulseGain[4]={1,1,1,1}, pulseTarget[4]={1,1,1,1}, previousPulse[4]={};
    uint32_t pulseRng=0x9e3779b9u;
    double stems[3]={};
    uint32_t rng=0x5a17c9e3u;
    double turboPhase=0,shaft=0,noiseSlow=0,noiseFast=0,relief=0,lastBoost=0,lastLoad=.2;
    double delay[1024]={};
    double runners[4][256]={},runnerDC[4]={};
    int runnerDelay[4]={};
    unsigned runnerCursor=0;
    unsigned cursor=0;
    int echo=1;
    explicit Renderer(double sampleRate):rate(sampleRate){
        // Effective pipe lengths 1.65 m, 0.62 m, 0.25 m; hot gas c=440 m/s.
        pipe.configure(440.0/(4*1.65),2.0,rate);
        mid.configure(440.0/(4*.62),2.8,rate);
        upper.configure(440.0/(4*.25),3.0,rate);
        intakeMode.configure(310,1.8,rate);
        body.configure(92,2.7,rate);chest.configure(235,2.1,rate);shell.configure(620,2.5,rate);edge.configure(1420,2.0,rate);
        mechanicalMode.configure(1850,2.2,rate);metalLow.configure(980,2.4,rate);metalHigh.configure(2750,2.8,rate);
        const double lengths[4]={.36,.41,.39,.45};
        for(int i=0;i<4;i++)runnerDelay[i]=std::clamp(int(lengths[i]/440*rate+.5),1,255);
        echo=std::clamp(int(2*.62/440*rate),1,1023);
        reflectionA=int(.0027*rate);reflectionB=int(.0063*rate);reflectionC=int(.0111*rate);
    }
    float step(double targetRpm,double targetLoad,double cut) {
        const double dt=1/rate;
        const double smooth=dt/(0.025+dt);
        rpm+=(targetRpm-rpm)*smooth;
        load+=(targetLoad-load)*smooth;
        const double ignition=(cut>.5 || (targetLoad<.015 && rpm>1800))?0.0:1.0;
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
            // Acoustic variation only: one bounded gain target per exhaust event.
            if(p>100 && previousPulse[i]<=100){pulseRng^=pulseRng<<13;pulseRng^=pulseRng>>17;pulseRng^=pulseRng<<5;pulseTarget[i]=.97+.06*(double(pulseRng)/4294967295.0);}
            previousPulse[i]=p;
            pulseGain[i]+=(pulseTarget[i]-pulseGain[i])*dt/(.004+dt);
            const double raw=(p-runnerDC[i])/180000.0;
            const double tau=.00018+.000045*i;
            runnerTone[i]+=(raw-runnerTone[i])*dt/(tau+dt);
            runners[i][runnerCursor]=pulseGain[i]*(.72*raw+.28*runnerTone[i]);
            runnerMix+=runners[i][(runnerCursor+256-runnerDelay[i])%256];
        }
        runnerCursor=(runnerCursor+1)%256;
        const double wave=x-.22*reflected+.20*runnerMix;
        // Coherent multipath radiation: all branches retain the phase of the gas pulse.
        const double a=acousticHistory[(acousticCursor+2048-reflectionA)%2048];
        const double b=acousticHistory[(acousticCursor+2048-reflectionB)%2048];
        const double c=acousticHistory[(acousticCursor+2048-reflectionC)%2048];
        acousticHistory[acousticCursor]=wave;acousticCursor=(acousticCursor+1)%2048;
        const double coherent=wave+.32*a-.18*b+.12*c;
        radiationFast+=(coherent-radiationFast)*dt/(.00065+dt);
        radiationSlow+=(coherent-radiationSlow)*dt/(.0028+dt);
        cycleBody+=(coherent-cycleBody)*dt/(.009+dt);
        // Parallel damped acoustic modes share the physical pressure excitation.
        const double idle=1.0-std::clamp((rpm-1000.0)/1800.0,0.0,1.0);
        const double rich=body.step(wave)*(.18+.12*idle)+chest.step(wave)*.16+shell.step(wave)*(.075+.035*load)+edge.step(wave)*(.025+.025*load);
        const double legacy=.55*wave+.26*pipe.step(wave)+.20*mid.step(wave)+.11*upper.step(wave)+rich;
        // I4 reference: dominant second/third firing orders, not independent oscillators.
        // Track the firing frequency while preserving the resonators' continuous state.
        if(std::abs(rpm-idleTunedRpm)>2.0){
            const double firing=rpm/30.0;
            idleSecond.configure(2*firing,4.0,rate);
            idleThird.configure(3*firing,4.0,rate);
            idleFourth.configure(4*firing,3.0,rate);
            idleTunedRpm=rpm;
        }
        const double lowOrders=.95*idleSecond.step(coherent)+.83*idleThird.step(coherent)+.52*idleFourth.step(coherent);
        const double reconstructed=(1-.65*idle)*(.65*radiationFast+.42*radiationSlow-.22*cycleBody+.12*coherent+.24*rich)+idle*lowOrders;
        const double blend=.25+.60*idle;
        const double exhaust=(1-blend)*legacy+blend*reconstructed;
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
        const double turbo=.009*shaft*shaft*(std::sin(turboPhase)+.18*std::sin(2*turboPhase))+.008*shaft*air;
        const double intake=.035*load*intakeMode.step(wave)+.004*load*air;
        const double blowoff=.045*relief*air;
        // Camshaft/crankshaft orders and valve-train radiation, provisional levels.
        mechanicalPhase=std::fmod(mechanicalPhase+2*pi*rpm/120*dt,2*pi);
        const double valveTick=std::pow(std::max(0.0,std::cos(8*mechanicalPhase)),8);
        mechanicalNoise+=(noise-mechanicalNoise)*dt/(.00018+dt);
        const double mechanical=.012*std::sin(2*mechanicalPhase)
            +.009*std::sin(4*mechanicalPhase)
            +(.013+.019*rpm/8000)*(1-.35*idle)*mechanicalMode.step(valveTick-.137)
            +.003*(noise-mechanicalNoise)*rpm/8000+.009*metalLow.step(valveTick-.137)+.006*metalHigh.step(valveTick-.137);
        stems[0]=exhaust;stems[1]=turbo+intake+blowoff;stems[2]=mechanical*(1-.94*idle);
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
