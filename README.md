# NoHardware Robotics Sim

Run a 3D pick-and-place experiment in a WebGL browser. Serve this directory with `python3 -m http.server 8000` and open http://localhost:8000. The 3D lab loads Three.js, cannon-es and Pyodide from jsDelivr. Classic 2D works offline.

Select **Play demo** or **Run Python**. Both reset the experiment. Drag to orbit and scroll to zoom. To pick the orange cube manually, set X to 12, Y to 5 and Z to -26. Grip, raise Y to 32, move X to 45, lower Y to 8 and release. Reset restores lost cubes.

Python runs in a disposable worker with a 60-second timeout. Only run trusted code. Use move(x,y,z) in cm, grip() and release(). Up to 500 commands play after the program finishes. There is no live sensor feedback. Save exports a script for this simulator.

The arm uses analytic inverse kinematics and kinematic links. Dynamic cubes interact with the table, links, fingers and each other at 120 simulation steps per second. Grip attaches a cube within 2 cm and holds it upright. This approximates grasping. The arm does not respond to contact forces or model motor torque, self-collision or pedestal collisions. Do not use these trajectories directly on hardware.

Run `node test-motion.mjs` with Python 3 installed for pose and command tests. Run `node test.js` for classic tasks.

## Motor bench

Open [the bench](bench.html) for a separate one-axis test. The blue lever rotates around the green Z shaft. The amber stop stays fixed. Run Sweep and choose First contact to inspect the interference. Orbit, zoom or use wireframe. Export CSV for angle, surface intersection flag and gravitational holding load.

Choose Moving arm or Fixed stop before importing a local STL (millimetres, up to 5 MB and 100k triangles each). Each mesh is recentered on its axis-aligned bounding box. Use XYZ offsets and Z rotation to place its center relative to the shaft at zero. Orient the shaft along Z in CAD first. Imports are temporary. Reset reloads the example.

This is a geometry screening tool. A BVH checks mesh surface intersections every whole degree, including both endpoints. It can miss enclosed parts and narrow collisions. It does not compute clearance or contact forces. Only the two selected meshes participate. Playback is prescribed and continues through collisions.

Static load magnitude = mass (kg) × 9.80665 × center-of-mass radius (m) × |cos(angle)|. The assembly's center of mass must lie on +X at zero with gravity along −Y. Enter the combined moving mass, radius and available output torque manually. RPM sets playback speed only. Results exclude acceleration, losses, flex, tolerances and heat. Run node test-motor.mjs for model tests.

## Local profiles and files

Select Create profile to save the current script. Sign in with the same username and password on this browser. Use Save to profile after editing. Profiles are local encrypted storage, not server accounts. Usernames are visible locally. Clearing site data removes saves. There is no password reset. Keep a separate export. Anyone with access to this browser can remove site data. Do not run untrusted Python.

Import or drop a UTF-8 .py script, a .json project or command array, or a .csv file (up to 256 KiB). Example JSON: [[12,5,-26],"grip",[12,32,-26],"release"]. CSV accepts an optional x,y,z header followed by numeric triples or a single grip or release per line. XYZ units are cm, Y is height. Classic joint angles and CAD files are unsupported. Import replaces the editor without running code. Downloads are unencrypted.

Run node test-projects.mjs on Node 22+ for import and local encryption tests.

## Classic 2D


- 3-link robot arm with CCD inverse kinematics and joint limits
- Drag target / arrow-key control, gripper pick-and-place
- Physics-ish blocks: gravity, bounce, friction, floor collision
- Tasks: Pick & Place, Reach Target, Stack Blocks; score /300
- Demo next step automates one stage. Run three stages for 300 points.
- Record waypoints, export Python or JSON for a real controller / ROS trajectory later

## Challenges

| Task | How to score 100 points |
| --- | --- |
| Pick & Place | Release a block into the highlighted bay. |
| Reach Target | Move the wrist within 16 pixels of the blue ring. |
| Stack Blocks | Release a block over the highlighted tower level. |

Blocks lock into completed slots. The tower uses assisted snapping, without general block-to-block collision physics. At zero gravity, release within 10 pixels vertically of the slot center. Reset or change tasks to restart while retaining recorded waypoints.

## Run
```bash
python3 -m http.server 8000
# open http://localhost:8000
```
Or just open `classic.html` directly.

## Controls
Drag red target • Arrow keys move • Space grip/release • R record waypoint

## Test
```bash
node test.js
```

## Roadmap / Waken angle
MuJoCo/Isaac-style scenes in browser, camera view, teleop data recording, imitation-learning dataset export, sim-to-real calibration, multi-robot tasks. Built for Waken Robotics Simulation Hackathon Jan 4–7, 2027.
