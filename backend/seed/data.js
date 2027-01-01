// Invented people for local use. Card numbers start with SAMPLE, and the Aadhaar numbers start
// with 0, which the real scheme never issues.

export const DEMO_PASSWORD = "demo-pass-123";

export const admin = {
  firstName: "Demo",
  lastName: "Admin",
  email: "admin@example.com",
  phone: "0000000000",
  role: "admin",
};

// `account` is the number of the Hardhat test account that the voter uses as a wallet.
export const voters = [
  {
    account: 2,
    firstName: "Asha",
    lastName: "Verma",
    email: "asha@example.com",
    cardNumber: "SAMPLE-0001",
    aadhaarNumber: "000000000001",
  },
  {
    account: 3,
    firstName: "Rohan",
    lastName: "Mehta",
    email: "rohan@example.com",
    cardNumber: "SAMPLE-0002",
    aadhaarNumber: "000000000002",
    registration: {
      birthDate: new Date("1994-03-12"),
      city: "Pune",
      state: "Maharashtra",
      address: "12 Sample Street",
    },
  },
  {
    account: 4,
    firstName: "Meera",
    lastName: "Nair",
    email: "meera@example.com",
    cardNumber: "SAMPLE-0003",
    aadhaarNumber: "000000000003",
    registration: {
      birthDate: new Date("1988-11-02"),
      city: "Kochi",
      state: "Kerala",
      address: "4 Example Road",
    },
  },
];

// Cards on the roll that no account has claimed, for trying sign-up.
export const spareCards = [
  { name: "Kabir Singh", cardNumber: "SAMPLE-0004", aadhaarNumber: "000000000004" },
  { name: "Leela Das", cardNumber: "SAMPLE-0005", aadhaarNumber: "000000000005" },
];

export const parties = [
  { name: "Circle Party", logo: "circle.png" },
  { name: "Triangle Party", logo: "triangle.png" },
  { name: "Square Party", logo: "square.png" },
];
