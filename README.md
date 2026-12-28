# NoHardware Robotics Sim

Robotics simulation for people without robotic components. Open `index.html` in any browser — no install, no hardware.

## What it does
- 3-link robot arm with CCD inverse kinematics and joint limits
- Drag target / arrow-key control, gripper pick-and-place
- Physics-ish blocks: gravity, bounce, friction, floor collision
- Tasks: Pick & Place, Reach Target, Stack Blocks; score /300
- Auto pick-and-place demo
- Record waypoints, export Python or JSON for a real controller / ROS trajectory later

## Run
```bash
python3 -m http.server 8000
# open http://localhost:8000
```
Or just open `index.html` directly.

## Controls
Drag red target • Arrow keys move • Space grip/release • R record waypoint

## Test
```bash
node test.js
```

## Roadmap / Waken angle
MuJoCo/Isaac-style scenes in browser, camera view, teleop data recording, imitation-learning dataset export, sim-to-real calibration, multi-robot tasks. Built for Waken Robotics Simulation Hackathon Jan 4–7, 2027.
