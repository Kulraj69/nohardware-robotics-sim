# NoHardware Robotics Sim

Robotics simulation for people without robotic components. Open `index.html` in any browser — no install, no hardware.

## What it does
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
Or just open `index.html` directly.

## Controls
Drag red target • Arrow keys move • Space grip/release • R record waypoint

## Test
```bash
node test.js
```

## Roadmap / Waken angle
MuJoCo/Isaac-style scenes in browser, camera view, teleop data recording, imitation-learning dataset export, sim-to-real calibration, multi-robot tasks. Built for Waken Robotics Simulation Hackathon Jan 4–7, 2027.
