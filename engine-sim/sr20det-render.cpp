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
    double outletDC=0,outletLP=0,wallLoss=0,sportFast=0,sportSlow=0;
    double pipeHistory[2048]={};unsigned pipeCursor=0;int pipeRoundTrip=1;
    double acousticHistory[2048]={};unsigned acousticCursor=0;int reflectionA=1,reflectionB=1,reflectionC=1;
    Resonator body, chest, shell, edge;
    double pulseWidth[4]={1,1,1,1}, widthTarget[4]={1,1,1,1}, runnerTail[4]={};
    double runnerTone[4]={}, pulseGain[4]={1,1,1,1}, pulseTarget[4]={1,1,1,1}, previousPulse[4]={};
    uint32_t pulseRng=0x9e3779b9u;
    double stems[7]={};
    double v13Blend=0,v13DC=0,v13Slow=0,v13MetalDC=0;
    double v13Age[4]={1,1,1,1},v13Power[4]={},v13Width[4]={.001,.001,.001,.001};
    Resonator v13Bass,v13Chest,v13Shell,v13Edge;
    double blockLow=0,blockMid=0,bodyLow=0,bodyMid=0;
    double eventAge[4]={1,1,1,1},eventPower[4]={},eventWidth[4]={.004,.004,.004,.004};
    double particleDC=0,particleLow=0,particleMid=0,particleHigh=0,jetLow=0,jetMid=0,jetHigh=0,metalEnvelope=0;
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
        v13Bass.configure(105,1.3,rate);v13Chest.configure(330,1.5,rate);v13Shell.configure(760,1.7,rate);v13Edge.configure(1450,1.5,rate);
        pipe.configure(440.0/(4*1.65),2.0,rate);
        mid.configure(440.0/(4*.62),2.8,rate);
        upper.configure(440.0/(4*.25),3.0,rate);
        intakeMode.configure(310,1.8,rate);
        body.configure(92,2.7,rate);chest.configure(235,2.1,rate);shell.configure(620,2.5,rate);edge.configure(1420,2.0,rate);
        mechanicalMode.configure(1850,2.2,rate);metalLow.configure(980,2.4,rate);metalHigh.configure(2750,2.8,rate);
        const double lengths[4]={.36,.41,.39,.45};
        for(int i=0;i<4;i++)runnerDelay[i]=std::clamp(int(lengths[i]/440*rate+.5),1,255);
        echo=std::clamp(int(2*.62/440*rate),1,1023);
        pipeRoundTrip=int(.0075*rate);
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
        const double u=std::clamp((rpm-3900.0)/2200.0,0.0,1.0);
        const double sport=u*u*(3-2*u)*(.35+.65*load);
        double runnerMix=0,particle=0,activity=0,burst=0,structure=0,turbulence=0;
        const double active=(targetLoad<.015&&rpm>1800)?0:1;v13Blend+=(active-v13Blend)*dt/(.045+dt);
        for(int i=0;i<4;i++){
            const double p=engine.exhaustPulse[i];
            runnerDC[i]+=(p-runnerDC[i])*dt/(.025+dt);
            // Acoustic variation only: one bounded gain target per exhaust event.
            if(p>100 && previousPulse[i]<=100){pulseRng^=pulseRng<<13;pulseRng^=pulseRng>>17;pulseRng^=pulseRng<<5;pulseTarget[i]=1+(.06+.13*sport)*(2*double(pulseRng)/4294967295.0-1);pulseRng^=pulseRng<<13;pulseRng^=pulseRng>>17;pulseRng^=pulseRng<<5;widthTarget[i]=1+(.15+.18*sport)*(2*double(pulseRng)/4294967295.0-1);}
            if(p>100 && previousPulse[i]<=100){eventAge[i]=0;eventPower[i]=std::clamp(p/180000.0,.03,2.0);eventWidth[i]=.0035*widthTarget[i];v13Age[i]=0;v13Power[i]=(.13+.9*load)*pulseTarget[i];v13Width[i]=(.0014-.0009*load)*widthTarget[i];}
            v13Age[i]+=dt;const double q=v13Age[i]/v13Width[i];
            if(q<40){const double front=q*std::exp(1-q),tail=(q/3)*std::exp(1-q/3);burst+=v13Power[i]*(front-.65*tail);structure+=v13Power[i]*(front-.45*(q/1.8)*std::exp(1-q/1.8));turbulence+=v13Power[i]*tail;}
            eventAge[i]+=dt;
            const double z=eventAge[i]/eventWidth[i];
            const double envelope=z<30?z*std::exp(1-z):0;
            const double energy=std::max(eventPower[i],std::clamp(p/180000.0,0.0,2.0));
            particle+=energy*pulseGain[i]*envelope;
            activity+=std::clamp(p/180000.0,0.0,2.0);
            previousPulse[i]=p;
            pulseGain[i]+=(pulseTarget[i]-pulseGain[i])*dt/(.004-.003*sport+dt);
            const double raw=(p-runnerDC[i])/180000.0;
            pulseWidth[i]+=(widthTarget[i]-pulseWidth[i])*dt/(.003+dt);
            const double tau=(.00018+.000045*i)*pulseWidth[i];
            runnerTone[i]+=(raw-runnerTone[i])*dt/(tau+dt);
            runnerTail[i]+=(raw-runnerTail[i])*dt/(.0018*pulseWidth[i]+dt);
            runners[i][runnerCursor]=pulseGain[i]*((.60+.35*sport)*raw+.30*runnerTone[i]+(.22-.12*sport)*runnerTail[i]+.45*sport*(raw-runnerTone[i]));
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
        // V10: lossy travelling-wave approximation, no RPM-tracking resonators.
        const double idle=1.0-std::clamp((rpm-1000.0)/1800.0,0.0,1.0);
        const double returning=pipeHistory[(pipeCursor+2048-pipeRoundTrip)%2048];
        wallLoss+=(returning-wallLoss)*dt/(.0009+dt);
        const double incident=.60*x+.85*runnerMix+.16*coherent;
        const double propagated=incident-.38*wallLoss;
        pipeHistory[pipeCursor]=propagated;pipeCursor=(pipeCursor+1)%2048;
        // Smooth asymmetric pressure radiation, followed by DC removal.
        const double shaped=propagated/(1+.24*std::abs(propagated))+.12*propagated*std::abs(propagated)/(1+propagated*propagated);
        outletDC+=(shaped-outletDC)*dt/(.045+dt);
        outletLP+=(shaped-outletDC-outletLP)*dt/(.0012-.00075*load+dt);
        sportFast+=(propagated-sportFast)*dt/(.00009+dt);
        sportSlow+=(propagated-sportSlow)*dt/(.00085+dt);
        const double rasp=sportFast-sportSlow;
        const double crack=rasp/(1+.35*std::abs(rasp));
        const double legacyExhaust=sport*(1.15*crack+.35*(runnerMix-radiationSlow))+1.6*(.95*outletLP+(.24+.24*load)*(shaped-outletDC-outletLP)+.30*radiationSlow+.12*(radiationFast-radiationSlow));
        // Deterministic turbulence, compressor tonal component and lift-off relief.
        rng^=rng<<13; rng^=rng>>17; rng^=rng<<5;
        const double noise=double(rng)/2147483648.0-1.0;
        noiseSlow+=(noise-noiseSlow)*dt/(.00045+dt);
        noiseFast+=(noise-noiseFast)*dt/(.000035+dt);
        const double air=noiseFast-noiseSlow;
        particleDC+=(particle-particleDC)*dt/(.025+dt);
        const double impulse=particle-particleDC;
        particleLow+=(impulse-particleLow)*dt/(.003+dt);
        particleMid+=(impulse-particleMid)*dt/(.0007+dt);
        particleHigh+=(impulse-particleHigh)*dt/(.00012+dt);
        jetLow+=(noise-jetLow)*dt/(.002+dt);
        jetMid+=(noise-jetMid)*dt/(.00035+dt);
        jetHigh+=(noise-jetHigh)*dt/(.000055+dt);
        const double jet=activity*(.075*jetLow+.018*(jetMid-jetLow)+.003*(jetHigh-jetMid));
        // Radiation paths are assembled below.
        const double targetShaft=std::clamp(engine.boost/.65,0.0,1.0);
        shaft+=(targetShaft-shaft)*dt/(.18+dt);
        turboPhase=std::fmod(turboPhase+2*pi*(900+4400*shaft)*dt,2*pi);
        if(lastLoad>.45 && targetLoad<.2 && lastBoost>.12)
            relief=std::max(relief,lastBoost);
        relief*=std::exp(-dt/.12);
        lastLoad=targetLoad;lastBoost=engine.boost;
        const double turbo=shaft*shaft*(.00008*std::sin(turboPhase)+.0007*(jetMid-jetLow)+.0003*(jetHigh-jetMid));
        const double intake=load*(.001*particleLow+.0008*activity*(jetMid-jetLow));
        const double blowoff=.006*relief*air;
        // Camshaft/crankshaft orders and valve-train radiation, provisional levels.
        mechanicalPhase=std::fmod(mechanicalPhase+2*pi*rpm/120*dt,2*pi);
        const double valveTick=std::pow(std::max(0.0,std::cos(8*mechanicalPhase)),8);
        mechanicalNoise+=(noise-mechanicalNoise)*dt/(.00018+dt);
        metalEnvelope+=(particle-metalEnvelope)*dt/(.001+dt);
        const double mechanical=.035*(particleMid-particleLow)+.004*metalEnvelope*(jetMid-jetLow)
            +(.013+.019*rpm/8000)*(1-.35*idle)*mechanicalMode.step(particleHigh-particleMid)
            +.0005*(noise-mechanicalNoise)*rpm/8000+.009*metalLow.step(particleHigh-particleMid)+.006*metalHigh.step(particleHigh-particleMid);
        // Seven continuous radiation paths; backfire is the eighth event bus in WebAudio.
        blockLow+=(impulse-blockLow)*dt/(.0022+dt);
        blockMid+=(impulse-blockMid)*dt/(.00045+dt);
        bodyLow+=(coherent-bodyLow)*dt/(.0045+dt);
        bodyMid+=(coherent-bodyMid)*dt/(.0011+dt);
        stems[0]=.65*particleLow+.48*(particleMid-particleLow)+(.20+.30*sport)*(particleHigh-particleMid);
        stems[1]=.18*(blockLow-cycleBody)+.12*(blockMid-blockLow);
        stems[2]=.18*legacyExhaust+.10*(runnerMix-radiationSlow);
        stems[3]=(.54+.28*sport)*legacyExhaust+jet-.10*(runnerMix-radiationSlow);
        stems[4]=mechanical*(.08+.22*(1-idle)*load);
        stems[5]=turbo+intake+blowoff;
        stems[6]=.12*(bodyLow-cycleBody)+.045*(bodyMid-bodyLow);
        // V13: independent event excitation, not a filtered copy of collector pressure.
        v13DC+=(burst-v13DC)*dt/(.025+dt);const double pulse=burst-v13DC;
        v13Slow+=(pulse-v13Slow)*dt/(.003+dt);
        v13MetalDC+=(structure-v13MetalDC)*dt/(.001+dt);
        const double impact=structure-v13MetalDC;
        const double bass=v13Bass.step(pulse),chest=v13Chest.step(pulse-v13Slow),shell=v13Shell.step(impact),edge=v13Edge.step(impact);
        const double gain=.55+.65*load,blend=v13Blend;
        // Reduce dominant legacy pressure only in active combustion regimes.
        stems[0]*=1-.65*blend;stems[2]*=1-.70*blend;stems[3]*=1-.70*blend;
        stems[0]+=blend*gain*(.50*pulse+.65*bass);
        stems[1]+=blend*gain*(.48*chest+.32*shell);
        stems[2]+=blend*gain*(.50*(pulse-v13Slow)+.40*chest);
        stems[3]+=blend*gain*(.65*bass+.55*pulse+.32*chest+.12*turbulence*(jetMid-jetLow));
        stems[4]+=blend*gain*(.30*shell+.17*edge+.12*impact);
        stems[6]+=blend*gain*.18*bass;
        double acoustic=0;for(double stem:stems)acoustic+=stem;
        return static_cast<float>(acoustic*.32);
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
        out[frames+i]=float(.32*(r->stems[0]+r->stems[2]+r->stems[3]));out[2*frames+i]=float(.32*r->stems[5]);out[3*frames+i]=float(.32*(r->stems[1]+r->stems[4]+r->stems[6]));
    }
    return frames;
}
int sr20_render_sources(Renderer* r,float* out,int frames,double rpm,double load,double cut){
    if(!r||!out||frames<1||frames>4096||!std::isfinite(rpm)||!std::isfinite(load)||!std::isfinite(cut))return 0;
    rpm=std::clamp(rpm,650.0,8000.0);load=std::clamp(load,0.0,1.0);
    for(int i=0;i<frames;i++){out[i]=r->step(rpm,load,cut);for(int j=0;j<7;j++)out[(j+1)*frames+i]=float(.32*r->stems[j]);}
    for(int i=0;i<8*frames;i++)if(!std::isfinite(out[i])){std::fill(out,out+8*frames,0.0f);return 0;}
    return frames;
}
int sr20_render(Renderer* r,float* out,int frames,double rpm,double load){
    return sr20_render_control(r,out,frames,rpm,load,0);
}
}
