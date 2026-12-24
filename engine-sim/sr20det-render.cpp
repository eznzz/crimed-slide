// Experimental streaming renderer. Reuse the exact pressure model tested by CI.
#define main sr20det_pressure_probe_main
#include "sr20det-probe.cpp"
#undef main
#include <new>
#include <cstdint>

namespace {
struct Renderer {
    Engine engine;
    double rate, rpm=850, load=0.2, dc=0, lp=0;
    explicit Renderer(double sampleRate):rate(sampleRate){}
    float step(double targetRpm,double targetLoad) {
        const double dt=1/rate;
        const double smooth=dt/(0.025+dt);
        rpm+=(targetRpm-rpm)*smooth;
        load+=(targetLoad-load)*smooth;
        const double pressure=engine.step(rpm,load,dt);
        // Remove static pressure, then apply provisional radiation bandwidth.
        dc+=(pressure-dc)*(dt/(0.035+dt));
        lp+=(pressure-dc-lp)*(dt/(0.00006+dt));
        return static_cast<float>(std::tanh(lp/18000.0)*0.8);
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
