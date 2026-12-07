// In-memory mock data for booking slots
const slots = [
  {
    id: 1,
    date: '2026-12-10',
    time: '09:00',
    duration: 30,
    isBooked: false,
  },
  {
    id: 2,
    date: '2026-12-10',
    time: '10:00',
    duration: 60,
    isBooked: true,
  },
  {
    id: 3,
    date: '2026-12-10',
    time: '11:30',
    duration: 45,
    isBooked: false,
  },
  {
    id: 4,
    date: '2026-12-11',
    time: '14:00',
    duration: 30,
    isBooked: true,
  },
  {
    id: 5,
    date: '2026-12-11',
    time: '15:30',
    duration: 60,
    isBooked: false,
  },
  {
    id: 6,
    date: '2026-12-12',
    time: '09:30',
    duration: 30,
    isBooked: false,
  },
];

module.exports = slots;
