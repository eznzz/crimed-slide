// Experimental reduced-order SR20DET model using upstream Engine Sim GasSystem.
// Prescribed crank speed and heat release; not a full combustion simulation.
#include "gas_system.h"
#include <algorithm>
#include <cmath>
#include <cstdio>
#include <cstdint>

constexpr double ambient = 101325.0;
constexpr double swept = 0.001998 / 4.0;
constexpr double clearance = swept / (8.5 - 1.0);
constexpr double pi = 3.141592653589793;
struct Engine {
    GasSystem cylinder[4], collector;
    double phase = 0;
    double boost = 0;
    double turbineSpeed=0, exhaustDrive=0, intakePressure=ambient*.35;
    double intakeTemperature=300, exhaustTemperature=500;
    double previous[4] = {};
    double exhaustPulse[4] = {}, exhaustJet[4] = {}, intakePulse[4] = {};
    double burnEnergy[4] = {}, burnFraction[4] = {}, burnDuration[4]={48,48,48,48};
    double mixtureLoad=.2,cycleMemory[4]={};
    uint32_t combustionRng=0x9e3779b9u;
    double cycleVariation(){combustionRng^=combustionRng<<13;combustionRng^=combustionRng>>17;combustionRng^=combustionRng<<5;return double(combustionRng)/2147483648.0-1.0;}
    static double burn(double angle){const double t=std::clamp(angle/48.0,0.0,1.0);return t*t*(3-2*t);}
    // Normalized finite-duration Wiebe-like heat release; zero before and unity after combustion.
    static double heatRelease(double angle,double duration){
        if(angle<=0)return 0;
        if(angle>=duration)return 1;
        const double t=angle/duration;
        static const double normalization=-std::expm1(-5.0);
        return -std::expm1(-5*t*t*t)/normalization;
    }
    const int order[4] = {0, 2, 3, 1};
    Engine() {
        collector.initialize(ambient, 0.002, 500);
        for (int i=0;i<4;++i) {
            previous[order[i]] = std::fmod(720.0-i*180.0,720.0);
            cylinder[order[i]].initialize(ambient, volume(previous[order[i]]), 300);
        }
    }
    static double volume(double angle) {
        const double theta=angle*pi/180.0, crank=.043, rod=.136;
        const double lateral=crank*std::sin(theta);
        const double travel=crank*(1-std::cos(theta))+rod-std::sqrt(rod*rod-lateral*lateral);
        return clearance+swept*travel/(2*crank);
    }
    double step(double rpm, double load, double dt, double ignition=1.0) {
        phase = std::fmod(phase + rpm*6.0*dt,720.0);
        static const double valveK = GasSystem::k_28inH2O(100.0);
        static const double outletK = GasSystem::k_28inH2O(180.0);
        // Provisional turbo spool model; boost is gauge pressure in atmospheres.
        // Reduced-order turbine inertia driven by exhaust activity and engine flow.
        const double flow=std::clamp((rpm-1000.0)/3500.0,0.0,1.0)*load;
        const double pressureDrive=std::clamp(exhaustDrive/35000.0,0.0,1.0);
        const double targetSpeed=std::clamp(flow*(.65+.35*pressureDrive),0.0,1.0);
        turbineSpeed+=(targetSpeed-turbineSpeed)*dt/((targetSpeed>turbineSpeed?.32:.24)+dt);
        const double targetBoost=.65*turbineSpeed*turbineSpeed*load;
        boost+=(targetBoost-boost)*dt/(.075+dt);
        const double targetIntake=ambient*(.35+.65*load+boost);
        intakePressure+=(targetIntake-intakePressure)*dt/(.035+dt);
        const double compressorTemperature=300*(1+(std::pow(1+boost,2.0/7.0)-1)/.72);
        intakeTemperature+=(300+.35*(compressorTemperature-300)-intakeTemperature)*dt/(.12+dt);
        const double intake=intakePressure;
        // Fuel demand follows throttle with a short asymmetric transient, not an instantaneous heat jump.
        mixtureLoad+=(load-mixtureLoad)*dt/((load>mixtureLoad?.045:.025)+dt);
        for(int i=0;i<4;++i) {
            const int c=order[i];
            const double a=std::fmod(phase+720.0-i*180.0,720.0);
            auto &g=cylinder[c];
            exhaustPulse[c]=0;exhaustJet[c]=0;intakePulse[c]=0;
            g.setVolume(volume(a));
            if(a<previous[c]) {
                const double random=cycleVariation();
                cycleMemory[c]=.35*cycleMemory[c]+.65*random;
                const double variation=.7*random+.3*cycleMemory[c];
                const double spread=.025+.045*(1-load);
                const double balance[4]={1.0,.985,1.015,.995};
                burnEnergy[c]=g.n()*constants::R*(250.0+1800.0*mixtureLoad)*ignition*balance[c]*(1+spread*variation);
                burnDuration[c]=std::clamp(46.0+4.0*variation+5.0*(1-mixtureLoad)+4.0*std::clamp((rpm-3000.0)/4500.0,0.0,1.0),40.0,60.0);
                burnFraction[c]=0;
            }
            const double fraction=heatRelease(a,burnDuration[c]);
            if(fraction>burnFraction[c]){g.changeEnergy(burnEnergy[c]*(fraction-burnFraction[c]));burnFraction[c]=fraction;}
            if(a>=140 && a<380) {
                GasSystem::FlowParameters p{};
                const double lift=std::sin(pi*(a-140)/240);
                p.k_flow=valveK*lift*lift;
                const double upstream=std::max(1.0,g.pressure()),downstream=std::max(1.0,collector.pressure());
                exhaustPulse[c]=std::max(0.0,upstream-downstream)*lift*lift;
                // Dimensionless compressible nozzle mass-flow proxy, evaluated before gas transfer.
                constexpr double gamma=1.34;
                static const double critical=std::pow(2/(gamma+1),gamma/(gamma-1));
                static const double chokedFactor=std::sqrt(2*gamma/(gamma-1)*(std::pow(critical,2/gamma)-std::pow(critical,(gamma+1)/gamma)));
                const double ratio=downstream/upstream;
                double flowFactor=0;
                if(ratio<=critical)flowFactor=chokedFactor;
                else if(ratio<1.0)flowFactor=std::sqrt(std::max(0.0,2*gamma/(gamma-1)*(std::pow(ratio,2/gamma)-std::pow(ratio,(gamma+1)/gamma))));
                exhaustJet[c]=std::clamp(upstream/350000.0*lift*lift*flowFactor,0.0,3.0);
                p.dt=dt; p.direction_x=1; p.system_0=&g; p.system_1=&collector;
                GasSystem::flow(p);
            }
            if(a>=350 && a<580) {
                const double lift=std::sin(pi*(a-350)/230);
                // Signed valve pressure excitation before transfer, including overlap reversion.
                intakePulse[c]=std::clamp((intake-g.pressure())/ambient,-2.0,2.0)*lift*lift;
                g.flow(valveK*lift*lift,dt,intake,intakeTemperature);
            }
            // Lumped cylinder wall heat transfer, with bounded positive temperature.
            const double wall=430.0;
            g.changeTemperature((wall-g.temperature())*dt/(.22+dt));
            previous[c]=a;
        }
        exhaustDrive+=(std::max(0.0,collector.pressure()-ambient)-exhaustDrive)*dt/(.06+dt);
        collector.flow(outletK,dt,ambient,300);
        collector.changeTemperature((450.0-collector.temperature())*dt/(.18+dt));
        exhaustTemperature+=(std::clamp(collector.temperature(),300.0,1200.0)-exhaustTemperature)*dt/(.25+dt);
        return collector.pressure()-ambient;
    }
};
int main(){
    if(std::abs(Engine::volume(0)-clearance)>1e-12 || std::abs(Engine::volume(180)-clearance-swept)>1e-12 || std::abs(Engine::volume(720)-clearance)>1e-12)return 3;
    if(Engine::burn(0)!=0 || Engine::burn(48)!=1 || std::abs(Engine::burn(24)-.5)>1e-12)return 4;
    for(double duration : {40.0,48.0,60.0}){
        double last=0;
        for(int i=0;i<=100;++i){const double f=Engine::heatRelease(duration*i/100,duration);if(!std::isfinite(f)||f<last||f>1.000000000001)return 6;last=f;}
        if(std::abs(last-1)>1e-12||Engine::heatRelease(-1,duration)!=0)return 7;
    }
    for(double rpm : {850.0,3000.0,7500.0}) {
        for(double load : {0.2,0.8}) {
            Engine e; double lo=1e20,hi=-1e20;
            for(int i=0;i<96000;++i) {
                double p=e.step(rpm,load,1.0/48000);
                if(!std::isfinite(p)||std::abs(p)>5e6) return 1;
                if(!std::isfinite(e.exhaustTemperature)||e.exhaustTemperature<300||e.exhaustTemperature>1200)return 5;
                if(i>=48000){lo=std::min(lo,p);hi=std::max(hi,p);}
            }
            std::printf("RPM %.0f load %.1f pressure span %.2f Pa\n",rpm,load,hi-lo);
            if(hi-lo<1.0) return 2;
        }
    }
    return 0;
}
