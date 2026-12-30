import fs from 'node:fs/promises';
import bcrypt from 'bcryptjs';
import { tx } from './index.js';

// The test users published in the lab final paper.
const USERS = [
  ['student1', 'Student One', 'student'],
  ['student2', 'Student Two', 'student'],
  ['staff1', 'Lab Staff One', 'staff'],
];
const TEST_PASSWORD = 'pass1234';

// name, description, lab, total quantity
const RESOURCES = [
  ['Digital Oscilloscope (Rigol DS1054Z)', 'Four-channel, 50 MHz bench oscilloscope with probes. Good for signal, filter and power-supply labs.', 'Electronics Lab 1', 5],
  ['Arduino Uno Starter Kit', 'Uno board, breadboard, sensors, servo and jumper wires in one box.', 'Embedded Systems Lab', 20],
  ['Raspberry Pi 4 (8 GB)', 'Comes with a 32 GB card, case and power supply, ready to boot.', 'IoT Lab', 10],
  ['Digital Multimeter (Fluke 117)', 'True-RMS multimeter with test leads and a carry case.', 'Electronics Lab 2', 15],
  ['Logic Analyzer (Saleae Logic 8)', 'Eight-channel USB logic analyzer for debugging I2C, SPI and UART.', 'Embedded Systems Lab', 2],
  ['VR Headset (Meta Quest 3)', 'Headset with two controllers for HCI and graphics projects.', 'Graphics Lab', 3],
  ['Function Generator (Siglent SDG1032X)', 'Two-channel, 30 MHz waveform generator with BNC leads.', 'Electronics Lab 1', 4],
  ['Bench Power Supply (Korad KA3005D)', 'Adjustable 0 to 30 V, 0 to 5 A supply with current limiting.', 'Electronics Lab 2', 8],
  ['ESP32 Development Board', 'Wi-Fi and Bluetooth microcontroller board with USB cable.', 'IoT Lab', 25],
  ['Soldering Station (Hakko FX-888D)', 'Temperature-controlled iron with stand, tips and solder.', 'Electronics Lab 2', 6],
  ['Depth Camera (Intel RealSense D435)', 'Stereo depth camera for robotics and computer vision work.', 'Robotics Lab', 2],
  ['Jetson Nano Developer Kit', 'Small GPU computer for running vision models at the edge.', 'Robotics Lab', 4],
  ['Network Switch (Cisco Catalyst 2960)', '24-port managed switch for VLAN and routing exercises.', 'Networks Lab', 6],
  ['Graphics Tablet (Wacom Intuos Pro)', 'Pressure-sensitive pen tablet for UI and media design.', 'Graphics Lab', 5],
];

const SCHEMA = new URL('./schema.sql', import.meta.url);

/** Creates the tables and inserts the demo data that is missing. With reset, bookings are cleared first. */
export async function setupDatabase({ reset = false } = {}) {
  const schema = await fs.readFile(SCHEMA, 'utf8');
  const hash = await bcrypt.hash(TEST_PASSWORD, 10);
  await tx(async (c) => {
    await c.query(schema);
    if (reset) await c.query('TRUNCATE bookings RESTART IDENTITY');
    for (const [username, name, role] of USERS) {
      await c.query(
        'INSERT INTO users (username, name, password_hash, role) VALUES ($1,$2,$3,$4) ON CONFLICT (username) DO NOTHING',
        [username, name, hash, role],
      );
    }
    for (const row of RESOURCES) {
      await c.query(
        'INSERT INTO resources (name, description, lab_location, total_quantity) VALUES ($1,$2,$3,$4) ON CONFLICT (name) DO NOTHING',
        row,
      );
    }
  });
  return { users: USERS.length, resources: RESOURCES.length };
}
