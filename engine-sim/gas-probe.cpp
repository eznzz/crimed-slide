// Integration test for upstream Engine Sim GasSystem; SI units.
#include "gas_system.h"
#include <cmath>
#include <cstdio>

int main() {
    constexpr double ambient = 101325.0;
    constexpr double volume = 0.001998 / 4.0;
    constexpr double dt = 1.0 / 48000.0;
    GasSystem gas;
    gas.initialize(ambient, volume, 300.0, GasSystem::Mix{});
    if (std::abs(gas.pressure() - ambient) > 0.01) return 1;
    const double initialMoles = gas.n();
    gas.changeTemperature(600.0);
    if (gas.pressure() < 2.9 * ambient) return 2;
    const double initialPressure = gas.pressure();
    const double k = GasSystem::k_28inH2O(100.0);
    double total = 0;
    for (int i = 0; i < 48000; ++i) {
        const double before = gas.pressure();
        const double flow = gas.flow(k, dt, ambient, 300.0, GasSystem::Mix{});
        const double after = gas.pressure();
        if (!std::isfinite(flow) || !std::isfinite(after) ||
            !std::isfinite(gas.temperature()) || gas.n() <= 0 ||
            flow < -1e-12 || after > before + 0.01 ||
            after < ambient - 0.01) return 3;
        total += flow;
    }
    if (total <= 0 || gas.n() >= initialMoles ||
        std::abs(initialMoles - gas.n() - total) > 1e-9 ||
        std::abs(gas.pressure() - ambient) > 10.0) return 4;
    std::printf("GasSystem: %.1f -> %.1f Pa; %.8f mol discharged\n",
                initialPressure, gas.pressure(), total);
    return 0;
}
