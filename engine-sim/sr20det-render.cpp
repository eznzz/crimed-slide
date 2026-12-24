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
    double exhaustBody=0, pulseBody=0, radiationLP=0, blockDC=0, blockLP=0;
    double outletLow=0,outletHigh=0,mechanicalDC=0;
    double bodyEnvelope=0,presenceEnvelope=0,voicingGain=1;
    double exhaustEnergy=0,mechanicalEnergy=0,mechanicalBalance=1;
    double mechLow=0,mechHigh=0,mechBodyEnergy=0,mechDetailEnergy=0,mechDetailGain=1;
    double exhaustMaskLow=0,exhaustMaskHigh=0,exhaustMaskEnergy=0;
    double valvePhase[4]={},valveImpact=0,valveRise=0;
    double seatImpact=0,seatRise=0;
    Resonator seatMode;
    bool valvePhaseReady=false;
    double blowdown[4]={},blowdownSlow=0,blowdownFast=0;
    double blockPressure[4]={},blockForceDC=0,blockForceLP=0;
    double sideForce[4]={},sideEdge=0,crankDC=0,crankLP=0;
    Resonator skirtMode,crankMode;
    Resonator exhaustBark,exhaustRasp;
    Resonator valveShell,headerShell,blockRib,coverMode,collectorShell,headMode;
    double headForce=0,headForceSlow=0;
    double exhaustValveImpact=0,exhaustValveRise=0;
    double limiterClock=0;bool limiter=false;
    double afterfireEnergy=0,afterfireBody=0,afterfireRise=0,afterfireShellDrive=0;
    Resonator afterfireShell;
    void afterfire(double strength){
        const double gain[3]={.16,.23,.27};
        afterfireEnergy=std::min(.75,afterfireEnergy+gain[exhaustProfile]*std::clamp(strength,0.0,1.0));
    }
    double stems[3]={};
    uint32_t rng=0x5a17c9e3u;
    double turboPhase=0,shaft=0,noiseSlow=0,noiseFast=0,relief=0,lastBoost=0,lastLoad=.2;
    double reliefFlow=0,throttleMemory=.2,inductionBody=0,inductionDC=0;
    Resonator inductionShell,plenumMode;
    double intakeReflection[4][256]={},plenumWave=0,throttleAcoustic=.2,throttleLP=0;
    double intakeRunners[4][256]={},intakeDelay[4]={};
    unsigned intakeCursor=0;
    double delay[1024]={};
    double tail[2048]={},tailLP=0,tailDC=0;
    double chamber[2048]={},chamberLP=0,chamberDelay=1;
    double mufflerAbsorption=0,mufflerReflection=0,tailWall=0;
    // Fixed sport exhaust voicing for the experimental 240SX renderer.
    double sportDrive=0,attackSlow=0,attackFast=0,attackDC=0;
    double previousTransient=0,nonlinearLP=0;
    int exhaustProfile=1; // 0 stock sport, 1 street sport, 2 racing
    // Effective acoustic lengths and reflection strengths, not measured hardware dimensions.
    const double chamberLength[3]={.78,.62,.38},tailLength[3]={2.65,2.4,1.95};
    const double chamberReflection[3]={.32,.24,.14},tailReflection[3]={.16,.12,.08};
    Resonator signature[3];
    unsigned chamberCursor=0;
    double chamberRead(double samples) const {const unsigned d=static_cast<unsigned>(samples);const double f=samples-d;return chamber[(chamberCursor+2048-d)%2048]*(1-f)+chamber[(chamberCursor+2047-d)%2048]*f;}
    unsigned tailCursor=0;double tailDelay=1,tailRound=1;
    double tailRead(double delaySamples) const {
        const unsigned d=static_cast<unsigned>(delaySamples);
        const double f=delaySamples-d;
        return tail[(tailCursor+2048-d)%2048]*(1-f)+tail[(tailCursor+2047-d)%2048]*f;
    }
    double runners[4][256]={},runnerDC[4]={};
    double runnerReturn[4][256]={},runnerLoss[4]={},collectorWave=0;
    double runnerDelay[4]={};
    const double runnerLength[4]={.36,.41,.39,.45};
    unsigned runnerCursor=0;
    unsigned cursor=0;
    int echo=1;
    double afterfireDecay[3]={},valveDecay=0,seatDecay=0,exhaustValveDecay=0,reliefDecay=0;
    explicit Renderer(double sampleRate):rate(sampleRate){
        const double decaySeconds[3]={.0042,.0028,.0021};
        for(int i=0;i<3;i++)afterfireDecay[i]=std::exp(-1/(rate*decaySeconds[i]));
        valveDecay=std::exp(-1/(rate*.00045));
        seatDecay=std::exp(-1/(rate*.00028));
        exhaustValveDecay=std::exp(-1/(rate*.00038));
        reliefDecay=std::exp(-1/(rate*.12));
        // Effective pipe lengths 1.65 m, 0.62 m, 0.25 m; hot gas c=440 m/s.
        pipe.configure(440.0/(4*1.65),2.0,rate);
        mid.configure(440.0/(4*.62),2.8,rate);
        upper.configure(440.0/(4*.25),2.0,rate);
        rasp.configure(920,1.3,rate);
        intakeMode.configure(310,1.8,rate);
        mechanicalMode.configure(1850,2.2,rate);
        valveShell.configure(2650,3.2,rate);
        seatMode.configure(2150,2.1,rate);
        headerShell.configure(1150,2.4,rate);
        blockRib.configure(720,2.0,rate);
        coverMode.configure(3200,2.6,rate);
        headMode.configure(1180,1.8,rate);
        skirtMode.configure(980,1.7,rate);
        crankMode.configure(480,1.4,rate);
        collectorShell.configure(1750,2.1,rate);
        afterfireShell.configure(1420,2.5,rate);
        inductionShell.configure(310,1.25,rate);
        plenumMode.configure(145,1.1,rate);
        signature[0].configure(440.0/(4*.78)*3,1.6,rate);
        signature[1].configure(440.0/(4*.62)*3,2.0,rate);
        signature[2].configure(440.0/(4*.38)*3,2.3,rate);
        exhaustBark.configure(430,1.15,rate);
        exhaustRasp.configure(1380,1.35,rate);
        for(int i=0;i<4;i++)runnerDelay[i]=std::clamp(runnerLength[i]/440*rate,1.0,254.0);
        chamberDelay=.62*rate/440;
        echo=std::clamp(int(2*.62/440*rate),1,1023);
        tailDelay=std::clamp(int(2.4/440*rate+.5),1,1023);
        tailRound=2*tailDelay;
    }
    float step(double targetRpm,double targetLoad,double cut) {
        const double dt=1/rate;
        const double smooth=dt/(0.025+dt);
        rpm+=(targetRpm-rpm)*smooth;
        load+=(targetLoad-load)*smooth;
        const double sportTarget=std::clamp(load*(.55+.45*std::clamp((rpm-1500)/4500,0.0,1.0)),0.0,1.0);
        sportDrive+=(sportTarget-sportDrive)*dt/(.09+dt);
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
        const double soundSpeed=std::sqrt(1.34*287.0*engine.exhaustTemperature);
        double runnerMix=0,blowdownMix=0;
        for(int i=0;i<4;i++){
            const double p=engine.exhaustPulse[i];
            // Pre-transfer compressible nozzle proxy with early blowdown emphasis.
            const double a=engine.previous[i];
            const double early=std::clamp((220-a)/80.0,0.0,1.0);
            const double jet=engine.exhaustJet[i]*(.65+1.35*early);
            blowdown[i]+=(jet-blowdown[i])*dt/(.00018+dt);
            blowdownMix+=blowdown[i];
            blockPressure[i]+=(engine.cylinder[i].pressure()/1000000.0-blockPressure[i])*dt/(.00018+dt);
            runnerDC[i]+=(p-runnerDC[i])*dt/(.025+dt);
            // Propagate the early jet through its own primary runner, not directly to the collector.
            const double returningWave=runnerReturn[i][runnerCursor];
            runners[i][runnerCursor]=(p-runnerDC[i])/180000.0+.18*blowdown[i]-.16*returningWave;
            runnerDelay[i]+=(std::clamp(runnerLength[i]*rate/soundSpeed,1.0,254.0)-runnerDelay[i])*dt/(.15+dt);
            const unsigned d=static_cast<unsigned>(runnerDelay[i]);const double f=runnerDelay[i]-d;
            const double arriving=runners[i][(runnerCursor+256-d)%256]*(1-f)+runners[i][(runnerCursor+255-d)%256]*f;
            const double lossHz=4200.0/(1+.5*runnerLength[i]);
            runnerLoss[i]+=(arriving-runnerLoss[i])*dt/(1/(2*pi*lossHz)+dt);
            const double forward=.82*arriving+.18*runnerLoss[i];
            runnerMix+=forward;
            // Approximate junction scattering: common collector pressure minus incident wave.
            const double reflection=std::clamp(.24*collectorWave-.30*forward,-2.0,2.0);
            runnerReturn[i][(runnerCursor+d)%256]+=reflection*(1-f);
            runnerReturn[i][(runnerCursor+d+1)%256]+=reflection*f;
        }
        for(int i=0;i<4;i++)runnerReturn[i][runnerCursor]=0;
        collectorWave+=(runnerMix*.25-collectorWave)*dt/(.00018+dt);
        runnerCursor=(runnerCursor+1)%256;
        // Feed a lossy exhaust transmission line from collector and individual runners.
        // Short pressure release into the same exhaust waveguide as combustion.
        const double rise[3]={.00035,.00020,.00012};
        const double shellGain[3]={.06,.12,.17};
        afterfireEnergy*=afterfireDecay[exhaustProfile];
        afterfireRise+=(afterfireEnergy-afterfireRise)*dt/(rise[exhaustProfile]+dt);
        afterfireBody+=(afterfireRise-afterfireBody)*dt/(.009+dt);
        afterfireShellDrive+=(afterfireRise-afterfireShellDrive)*dt/(.001+dt);
        const double afterfirePulse=afterfireRise-afterfireBody+shellGain[exhaustProfile]*afterfireShell.step(afterfireRise-afterfireShellDrive);
        blowdownSlow+=(blowdownMix-blowdownSlow)*dt/(.0012+dt);
        blowdownFast+=(blowdownMix-blowdownFast)*dt/(.00010+dt);
        const double jetEdge=blowdownFast-blowdownSlow;
        const double bark=(.10+.16*load)*jetEdge+.12*exhaustBark.step(jetEdge)+.08*exhaustRasp.step(jetEdge);
        const double inlet=.55*x-.09*reflected+.65*runnerMix+afterfirePulse+bark;
        // Temperature-dependent propagation with fractional delay to avoid zipper noise.
        chamberDelay+=(std::clamp(chamberLength[exhaustProfile]*rate/soundSpeed,1.0,1022.0)-chamberDelay)*dt/(.15+dt);
        const double chamberReturn=chamberRead(2*chamberDelay);
        chamberLP+=(chamberReturn-chamberLP)*dt/(.00032+dt);
        // Lossy expansion chamber: low-frequency reflection and weaker high-frequency return.
        mufflerReflection+=(chamberReturn-mufflerReflection)*dt/(1/(2*pi*650)+dt);
        chamber[chamberCursor]=inlet-chamberReflection[exhaustProfile]*chamberLP-.12*mufflerReflection;
        const double chamberOut=chamberRead(chamberDelay);
        chamberCursor=(chamberCursor+1)%2048;
        tailDelay+=(std::clamp(tailLength[exhaustProfile]*rate/soundSpeed,1.0,1022.0)-tailDelay)*dt/(.15+dt);
        tailRound=2*tailDelay;
        const double returning=tailRead(tailRound);
        tailLP+=(returning-tailLP)*dt/(.00024+dt);
        // Frequency-dependent transmission through the muffler and tailpipe.
        mufflerAbsorption+=(chamberOut-mufflerAbsorption)*dt/(1/(2*pi*1800)+dt);
        // Fixed less restrictive sport muffler; retain the chamber path and its reflections.
        const double direct[3]={.72,.86,.95};
        const double mix=direct[exhaustProfile];
        const double transmitted=.78*(mix*chamberOut+(1-mix)*mufflerAbsorption)+.22*inlet;
        tailWall+=(returning-tailWall)*dt/(1/(2*pi*900)+dt);
        tail[tailCursor]=transmitted-tailReflection[exhaustProfile]*tailLP-.08*tailWall;
        const double outlet=tailRead(tailDelay);
        tailCursor=(tailCursor+1)%2048;
        tailDC+=(outlet-tailDC)*dt/(.045+dt);
        const double wave=outlet-tailDC;
        // Parallel radiation band: preserve the bass path, emphasize pressure-wave detail.
        outletLow+=(wave-outletLow)*dt/(1/(2*pi*320)+dt);
        outletHigh+=(wave-outletHigh)*dt/(1/(2*pi*2600)+dt);
        const double outletPresence=outletHigh-outletLow;
        // Slow energy tracking avoids firing-cycle gain modulation.
        const double envStep=dt/(.18+dt);
        bodyEnvelope+=(exhaustBody*exhaustBody-bodyEnvelope)*envStep;
        presenceEnvelope+=(outletPresence*outletPresence-presenceEnvelope)*envStep;
        const double targetRatio[3]={.10,.15,.19};
        const double desired=std::clamp(targetRatio[exhaustProfile]*std::sqrt(bodyEnvelope/(presenceEnvelope+1e-8)),1.0,2.4);
        voicingGain+=(desired-voicingGain)*dt/(.25+dt);
        const double signatureGain[3]={.08,.14,.19};
        double signatureTone=0;
        for(int i=0;i<3;i++){const double response=signature[i].step(outletPresence);if(i==exhaustProfile)signatureTone=signatureGain[i]*response;}
        // Bounded asymmetric pressure radiation, restricted to the transient band.
        attackSlow+=(wave-attackSlow)*dt/(.00075+dt);
        attackFast+=(wave-attackFast)*dt/(.00009+dt);
        const double transient=attackFast-attackSlow;
        // Four interpolated substeps approximate band-limited asymmetric radiation.
        // Bounded pressure shaping, not a full nonlinear gas-wave solver.
        const double asymmetry[3]={.10,.18,.24};
        const double subDt=dt*.25;
        const double cutoff=std::min(5500.0,rate*.16);
        const double alpha=subDt/(1/(2*pi*cutoff)+subDt);
        double shaped=0;
        for(int k=1;k<=4;k++){
            const double u=previousTransient+(transient-previousTransient)*(.25*k);
            const double bounded=std::tanh(2.5*u)/2.5;
            const double pressure=bounded+asymmetry[exhaustProfile]*bounded*bounded*(.5+.5*sportDrive);
            nonlinearLP+=(pressure-nonlinearLP)*alpha;
            shaped+=nonlinearLP*.25;
        }
        previousTransient=transient;
        attackDC+=(shaped-attackDC)*dt/(.018+dt);
        const double attackScale[3]={.45,1.0,1.35};
        const double sportAttack=attackScale[exhaustProfile]*(.20+.50*sportDrive)*(shaped-attackDC);
        // Broadband pressure radiation: parallel body and transient paths, no tuned oscillator bank.
        exhaustBody+=(wave-exhaustBody)*dt/(.00085+dt);
        pulseBody+=(runnerMix-pulseBody)*dt/(.00055+dt);
        const double edge=wave-exhaustBody;
        const double pulseEdge=runnerMix-pulseBody;
        const double radiation=.85*edge+.22*pulseEdge;
        radiationLP+=(radiation-radiationLP)*dt/(.000085+dt);
        const double idleWeight=std::clamp((1800-rpm)/950.0,0.0,1.0);
        // Valve events excite structural modes, with finite-duration impacts.
        const double camSpeed=std::clamp(rpm/8000.0,0.0,1.0);
        const double seatStrength=.45+.55*camSpeed*camSpeed;
        for(int i=0;i<4;i++){
            const double a=engine.previous[i],old=valvePhase[i];
            if(valvePhaseReady){
                const auto crossed=[&](double angle){return a>=old?(old<angle&&a>=angle):(old<angle||a>=angle);};
                if(crossed(140)){valveImpact+=.45+.35*load;exhaustValveImpact+=.35+.45*load;}
                if(crossed(350))valveImpact+=.12+.10*camSpeed;
                if(crossed(380)){valveImpact+=.40;seatImpact+=.42*seatStrength;exhaustValveImpact+=.55;}
                if(crossed(580)){valveImpact+=.25;seatImpact+=.32*seatStrength;}
            }
            valvePhase[i]=a;
        }
        valvePhaseReady=true;
        valveImpact*=valveDecay;
        valveRise+=(valveImpact-valveRise)*dt/(.00007+dt);
        seatImpact*=seatDecay;
        seatRise+=(seatImpact-seatRise)*dt/(.00010+dt);
        const double impact=valveRise;
        const double seatRadiation=seatMode.step(seatRise);
        exhaustValveImpact*=exhaustValveDecay;
        exhaustValveRise+=(exhaustValveImpact-exhaustValveRise)*dt/(.00009+dt);
        const double pipeMetal=(.06+.16*load)*upper.step(pulseEdge)+(.045+.10*load)*headerShell.step(exhaustValveRise)
            +(.035+.09*load)*collectorShell.step(.65*jetEdge+.35*exhaustValveRise);
        const double highLoad=load*std::clamp((rpm-4500)/2500,0.0,1.0);
        const double exhaust=((.82-.16*load-.12*highLoad)*exhaustBody+(.65+.45*load)*radiationLP+.18*wave+pipeMetal+(.65+.55*load)*voicingGain*outletPresence+.20*jetEdge+sportAttack+signatureTone)
            *(1.0+.40*load+1.15*idleWeight);
        // Deterministic turbulence, compressor tonal component and lift-off relief.
        rng^=rng<<13; rng^=rng>>17; rng^=rng<<5;
        const double noise=double(rng)/2147483648.0-1.0;
        noiseSlow+=(noise-noiseSlow)*dt/(.00045+dt);
        noiseFast+=(noise-noiseFast)*dt/(.000035+dt);
        const double air=noiseFast-noiseSlow;
        const double targetShaft=std::clamp(engine.boost/.65,0.0,1.0);
        shaft+=(targetShaft-shaft)*dt/((targetShaft>shaft?.24:.42)+dt);
        turboPhase=std::fmod(turboPhase+2*pi*(900+4400*shaft)*dt,2*pi);
        throttleMemory+=(targetLoad-throttleMemory)*dt/(.10+dt);
        if(lastLoad>=.2 && targetLoad<.2 && throttleMemory>.35 && lastBoost>.12)
            relief=std::max(relief,lastBoost);
        relief*=reliefDecay;
        lastLoad=targetLoad;lastBoost=engine.boost;
        const double boostWeight=std::clamp(engine.boost/.65,0.0,1.0);
        const double turbo=.0016*shaft*shaft*boostWeight*(std::sin(turboPhase)+.06*std::sin(2*turboPhase))+.00045*shaft*boostWeight*air;
        const double intakeLengths[4]={.29,.31,.30,.32};
        const double intakeSpeed=std::sqrt(1.4*287.0*std::clamp(engine.intakeTemperature,280.0,450.0));
        double intakeMix=0;
        for(int i=0;i<4;i++){
            intakeRunners[i][intakeCursor]=engine.intakePulse[i]-.12*intakeReflection[i][intakeCursor];
            intakeReflection[i][intakeCursor]=0;
            const double target=std::clamp(intakeLengths[i]*rate/intakeSpeed,1.0,254.0);
            if(intakeDelay[i]<1)intakeDelay[i]=target;
            intakeDelay[i]+=(target-intakeDelay[i])*dt/(.10+dt);
            const unsigned d=static_cast<unsigned>(intakeDelay[i]);const double f=intakeDelay[i]-d;
            const double arriving=intakeRunners[i][(intakeCursor+256-d)%256]*(1-f)+intakeRunners[i][(intakeCursor+255-d)%256]*f;
            intakeMix+=arriving;
            const double reflected=std::clamp(.20*plenumWave-.25*arriving,-1.0,1.0);
            intakeReflection[i][(intakeCursor+d)%256]+=reflected*(1-f);
            intakeReflection[i][(intakeCursor+d+1)%256]+=reflected*f;
        }
        plenumWave+=(.25*intakeMix-plenumWave)*dt/(.00035+dt);
        intakeCursor=(intakeCursor+1)%256;
        inductionBody+=(intakeMix-inductionBody)*dt/(.00065+dt);
        inductionDC+=(inductionBody-inductionDC)*dt/(.025+dt);
        const double inductionPulse=inductionBody-inductionDC;
        throttleAcoustic+=(load-throttleAcoustic)*dt/(.045+dt);
        const double aperture=.12+.88*throttleAcoustic;
        const double throttleCutoff=450+3150*aperture*aperture;
        const double plenum=.018*inductionPulse+.035*inductionShell.step(inductionPulse)+.022*plenumMode.step(inductionPulse);
        throttleLP+=(plenum-throttleLP)*dt/(1/(2*pi*throttleCutoff)+dt);
        const double intake=aperture*throttleLP+.00025*load*air;
        reliefFlow+=(relief-reliefFlow)*dt/(.012+dt);
        const double blowoff=.009*reliefFlow*air;
        // Engine block radiation derived from pressure excitation rather than free-running tones.
        blockDC+=(runnerMix-blockDC)*dt/(.012+dt);
        blockLP+=(runnerMix-blockDC-blockLP)*dt/(.00032+dt);
        // Damped metal structure response excited only by actual pressure transients.
        // Cylinder pressure excites the block independently of exhaust pressure.
        // Reduced-order slider-crank force proxies, normalized by 1 MPa piston pressure.
        double sideTransient=0,crankTorque=0;
        const double inertia=.12*(rpm/8000.0)*(rpm/8000.0);
        for(int i=0;i<4;i++){
            const double theta=engine.previous[i]*pi/180.0;
            const double sn=std::sin(theta),cs=std::cos(theta);
            const double rodSin=(.043/.136)*sn;
            const double rodCos=std::sqrt(1-rodSin*rodSin);
            const double axial=blockPressure[i]-ambient/1000000.0-inertia*(cs+(.043/.136)*(2*cs*cs-1));
            const double lateral=std::clamp(axial*rodSin/rodCos,-3.0,3.0);
            sideForce[i]+=(lateral-sideForce[i])*dt/(.00045+dt);
            sideTransient+=std::abs(lateral-sideForce[i]);
            crankTorque+=axial*(sn+cs*rodSin/rodCos);
        }
        sideEdge+=(sideTransient-sideEdge)*dt/(.012+dt);
        crankDC+=(crankTorque-crankDC)*dt/(.025+dt);
        crankLP+=(crankTorque-crankDC-crankLP)*dt/(.0007+dt);
        const double pistonRadiation=skirtMode.step(sideTransient-sideEdge);
        const double crankRadiation=crankMode.step(crankTorque-crankDC-crankLP);
        const double blockForce=blockPressure[0]+blockPressure[1]+blockPressure[2]+blockPressure[3];
        blockForceDC+=(blockForce-blockForceDC)*dt/(.018+dt);
        blockForceLP+=(blockForce-blockForceDC-blockForceLP)*dt/(.00065+dt);
        const double forceEdge=blockForce-blockForceDC-blockForceLP;
        headForce+=(forceEdge-headForce)*dt/(.00012+dt);
        headForceSlow+=(headForce-headForceSlow)*dt/(.0008+dt);
        const double headRadiation=headMode.step(headForce-headForceSlow+.12*impact);
        const double metalExcitation=runnerMix-blockDC-blockLP+.35*forceEdge;
        const double metal=.18*mechanicalMode.step(metalExcitation)+.09*rasp.step(metalExcitation)
            +.14*blockRib.step(forceEdge)+.055*coverMode.step(impact)+(.07+.07*load)*headRadiation;
        const double mechanical=.22*blockLP+.08*radiationLP+.045*blockForceLP+.055*forceEdge+metal*(.65+.65*load+.25*highLoad)
            +(.045+.035*rpm/8000)*valveShell.step(impact)+.018*impact+(.06+.04*load)*seatRadiation+(.045+.045*load)*pistonRadiation+.035*crankRadiation;
        mechanicalDC+=(mechanical-mechanicalDC)*dt/(.025+dt);
        // Slow source balance, limited to high-load mechanical masking; no broadband AGC.
        const double rawMechanical=mechanical-mechanicalDC;
        // Parallel presence band; retain the low-frequency body without broadband gain.
        mechLow+=(rawMechanical-mechLow)*dt/(1/(2*pi*450)+dt);
        mechHigh+=(rawMechanical-mechHigh)*dt/(1/(2*pi*3400)+dt);
        const double detail=mechHigh-mechLow;
        const double env=dt/(.22+dt);
        mechBodyEnergy+=(mechLow*mechLow-mechBodyEnergy)*env;
        mechDetailEnergy+=(detail*detail-mechDetailEnergy)*env;
        const double detailTarget=.24+.10*load;
        // Compare both sources through identical presence filters, before stem limiting.
        exhaustMaskLow+=(exhaust-exhaustMaskLow)*dt/(1/(2*pi*450)+dt);
        exhaustMaskHigh+=(exhaust-exhaustMaskHigh)*dt/(1/(2*pi*3400)+dt);
        const double mask=exhaustMaskHigh-exhaustMaskLow;
        exhaustMaskEnergy+=(mask*mask-exhaustMaskEnergy)*env;
        const double maskRatio[3]={.65,.78,.85};
        const double bodyTarget=detailTarget*std::sqrt(mechBodyEnergy/(mechDetailEnergy+1e-8));
        const double maskTarget=maskRatio[exhaustProfile]*std::sqrt(exhaustMaskEnergy/(mechDetailEnergy+1e-8));
        const double desiredDetail=std::clamp(std::max(bodyTarget,1+highLoad*(maskTarget-1)),1.0,2.2);
        mechDetailGain+=(desiredDetail-mechDetailGain)*dt/(.30+dt);
        const double mechanicalAC=rawMechanical+(mechDetailGain-1)*detail;
        const double balanceStep=dt/(.35+dt);
        exhaustEnergy+=(exhaust*exhaust-exhaustEnergy)*balanceStep;
        mechanicalEnergy+=(mechanicalAC*mechanicalAC-mechanicalEnergy)*balanceStep;
        const double ratio[3]={.30,.32,.34};
        const double correction=std::clamp(ratio[exhaustProfile]*std::sqrt(exhaustEnergy/(mechanicalEnergy+1e-8)),1.0,1.65);
        const double balanceTarget=1+highLoad*(correction-1);
        mechanicalBalance+=(balanceTarget-mechanicalBalance)*dt/(.30+dt);
        stems[0]=exhaust;stems[1]=turbo+intake+blowoff;stems[2]=mechanicalAC*mechanicalBalance;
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
int sr20_set_exhaust_profile(Renderer* r,int profile){if(!r||profile<0||profile>2)return 0;r->exhaustProfile=profile;return 1;}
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
    // Extended control word: 2+strength (no cut), 4+strength (cut). One event per block.
    if(cut>=2){const bool ignitionCut=cut>=4;r->afterfire(cut-(ignitionCut?4:2));cut=ignitionCut?1:0;}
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
