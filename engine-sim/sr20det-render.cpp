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
        g=1-radius;
    }
    double step(double x){
        const double y=g*x+a*y1+b*y2;
        y2=y1;y1=y;return y;
    }
};
struct Renderer {
    Engine engine;
    double rate, rpm=850, load=0.2, dc=0, lp=0;
    Resonator pipe,mid,upper;
    double delay[1024]={};
    unsigned cursor=0;
    int echo=1;
    explicit Renderer(double sampleRate):rate(sampleRate){
        // Effective pipe lengths 1.65 m, 0.62 m, 0.25 m; hot gas c=440 m/s.
        pipe.configure(440.0/(4*1.65),2.0,rate);
        mid.configure(440.0/(4*.62),2.8,rate);
        upper.configure(440.0/(4*.25),3.0,rate);
        echo=std::clamp(int(2*.62/440*rate),1,1023);
    }
    float step(double targetRpm,double targetLoad) {
        const double dt=1/rate;
        const double smooth=dt/(0.025+dt);
        rpm+=(targetRpm-rpm)*smooth;
        load+=(targetLoad-load)*smooth;
        const double pressure=engine.step(rpm,load,dt);
        // Remove static pressure, then apply provisional radiation bandwidth.
        dc+=(pressure-dc)*(dt/(0.035+dt));
        lp+=(pressure-dc-lp)*(dt/(0.00006+dt));
        const double x=lp/18000.0;
        const double reflected=delay[(cursor+1024-echo)%1024];
        delay[cursor]=x;cursor=(cursor+1)%1024;
        const double wave=x-.22*reflected;
        const double acoustic=.58*wave+.15*pipe.step(wave)+.12*mid.step(wave)+.08*upper.step(wave);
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
int sr20_render(Renderer* r,float* out,int frames,double rpm,double load){
    if(!r||!out||frames<1||frames>4096||!std::isfinite(rpm)||!std::isfinite(load)) return 0;
    rpm=std::clamp(rpm,650.0,8000.0);
    load=std::clamp(load,0.0,1.0);
    for(int i=0;i<frames;++i){
        out[i]=r->step(rpm,load);
        if(!std::isfinite(out[i])) {
            std::fill(out,out+frames,0.0f);
            return 0;
        }
    }
    return frames;
}
}
