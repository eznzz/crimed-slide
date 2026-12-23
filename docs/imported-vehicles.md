# Imported vehicles
180SX and 911 use actual wheel mesh names; S15 uses actual material names from GLB. Split indexed triangles into four spatial quadrants after world alignment. Tire and rim bounds define independent pivots and measured radii; brakes steer but do not spin (combined brake meshes are not yet separated into rotor/caliper). Physics uses measured mounts and radii, provisional mass and CG. Axes are initially +X; camber fitting and visual verification pending. Existing 240SX binder unchanged. Lights/exhaust retain generic bounds-based placement.

Stock FD (`stock-fd`): catalog registration only; provisional length 4.285 m and generic stock audio parameters (not a physical cylinder specification). Model-specific calibration, attribution review and visual/runtime verification deferred at user request.

CI validation: MotorV8 test still renders and checks finite audio samples for stock-fd but excludes its placeholder/default shared sound from uniqueness assertion; independent sound integration is explicitly deferred.
