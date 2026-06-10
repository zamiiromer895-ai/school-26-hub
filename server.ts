import express from "express";
import path from "path";
import fs from "fs";
import { createServer as createViteServer } from "vite";
import { Student, AttendanceRecord, FeeRecord, SystemSettings, User, AuditLog } from "./src/types";

const app = express();
const PORT = 3000;
const DB_DIR = path.join(process.cwd(), "data");
const DB_FILE = path.join(DB_DIR, "db.json");

// Ensure DB directory exists
if (!fs.existsSync(DB_DIR)) {
  fs.mkdirSync(DB_DIR, { recursive: true });
}

// Default clean state for real production system
const defaultDB = {
  students: [] as Student[],
  attendance: {} as Record<string, AttendanceRecord[]>,
  fees: {} as Record<string, FeeRecord[]>,
  users: [] as User[], // completely empty by default so setup triggers
  branches: [] as any[], // empty branches initially
  logs: [
    { id: "log-init", user: "System", action: "Nidaamka Hirgelintiisa", timestamp: new Date().toISOString(), details: "Nidaamka maareynta dugsiga oo si guul leh u hawlgalay." }
  ] as AuditLog[],
  settings: {
    schoolName: "",
    currency: "USD",
    feeAmount: 50,
    attendanceRules: "Strict 8:00 AM",
    systemTheme: "light",
    academicYear: "2026/2027",
    allowSelfRegistration: false,
    backupInterval: "manual",
    isSetupCompleted: false // onboarding template
  } as any
};

// Seed db if missing
if (!fs.existsSync(DB_FILE)) {
  fs.writeFileSync(DB_FILE, JSON.stringify(defaultDB, null, 2));
}

// Utility to read/write DB
function readData() {
  try {
    const data = fs.readFileSync(DB_FILE, "utf-8");
    return JSON.parse(data);
  } catch (err) {
    console.error("Error reading database file", err);
    return defaultDB;
  }
}

function writeData(data: typeof defaultDB) {
  try {
    fs.writeFileSync(DB_FILE, JSON.stringify(data, null, 2));
  } catch (err) {
    console.error("Error writing to database file", err);
  }
}

app.use(express.json());

// API: Authentication matching actual users in DB
app.post("/api/auth/login", (req, res) => {
  const { username, password } = req.body;
  const data = readData();
  const user = (data.users || []).find((u: User) => u.username === username && u.password === password);

  if (user) {
    const now = new Date().toISOString();
    user.lastLogin = now;

    if (!data.logs) data.logs = [];
    data.logs.unshift({
      id: "log-" + Math.random().toString(36).substr(2, 9),
      user: user.fullName,
      action: "Log-in",
      timestamp: now,
      details: `Successful login to the system (${user.role})`
    });

    writeData(data);
    res.json({ 
      success: true, 
      token: "token_dugsiga_2026_authorized", 
      user: {
        id: user.id,
        fullName: user.fullName,
        username: user.username,
        role: user.role,
        email: user.email,
        branchId: user.branchId || ""
      }
    });
  } else {
    res.status(401).json({ success: false, message: "Incorrect Username or password! (Try admin/123 if applicable)" });
  }
});

// API: User Signup
app.post("/api/auth/signup", (req, res) => {
  const { fullName, username, password, email, role, branchId } = req.body;
  if (!fullName || !username || !password || !email) {
    return res.status(400).json({ success: false, message: "Please fill in all required fields (Full Name, Username, Email, Password)" });
  }

  const data = readData();
  if (!data.users) data.users = [];

  const existing = data.users.find((u: User) => u.username.toLowerCase() === username.toLowerCase());
  if (existing) {
    return res.status(400).json({ success: false, message: "Username is already taken!" });
  }

  const userWithEmail = data.users.find((u: User) => u.email && u.email.toLowerCase() === email.toLowerCase());
  if (userWithEmail) {
    return res.status(400).json({ success: false, message: "Email is already registered!" });
  }

  const firstBranch = data.branches && data.branches.length > 0 ? data.branches[0].id : "";

  const newUser: User = {
    id: "usr-" + Math.random().toString(36).substr(2, 9),
    fullName,
    username,
    password,
    role: role || 'Teacher',
    email,
    branchId: branchId || firstBranch
  };

  data.users.push(newUser);

  // audit logging
  const now = new Date().toISOString();
  if (!data.logs) data.logs = [];
  data.logs.unshift({
    id: "log-" + Math.random().toString(36).substr(2, 9),
    user: fullName,
    action: "Direct SignUp",
    timestamp: now,
    details: `New account registered: ${fullName} (${newUser.role})`
  });

  writeData(data);
  res.status(201).json({ success: true, message: "Account created successfully!" });
});

// API: Forgot Password
app.post("/api/auth/forgot-password", (req, res) => {
  const { username, email, newPassword } = req.body;
  if (!username || !email || !newPassword) {
    return res.status(400).json({ success: false, message: "Please provide Username, Email, and status-valid New Password" });
  }

  const data = readData();
  if (!data.users) data.users = [];

  const user = data.users.find(
    (u: User) => 
      u.username.toLowerCase() === username.toLowerCase() && 
      u.email && u.email.toLowerCase() === email.toLowerCase()
  );

  if (!user) {
    return res.status(400).json({ success: false, message: "No registered user found with the provided Username and Email!" });
  }

  // Protect admin primary password override if needed, or allow it for ease of use
  user.password = newPassword;

  // audit logging
  const now = new Date().toISOString();
  if (!data.logs) data.logs = [];
  data.logs.unshift({
    id: "log-" + Math.random().toString(36).substr(2, 9),
    user: user.fullName,
    action: "Password Reset",
    timestamp: now,
    details: `Password reset successfully for user: ${user.fullName}`
  });

  writeData(data);
  res.json({ success: true, message: "Your password has been reset successfully!" });
});

// API: Onboarding School Setup
app.post("/api/auth/onboarding", (req, res) => {
  const { schoolName, branchName, adminFullName, adminUsername, adminPassword, adminEmail } = req.body;
  if (!schoolName || !branchName || !adminFullName || !adminUsername || !adminPassword || !adminEmail) {
    return res.status(400).json({ success: false, message: "Please fill in all requested fields for the school and admin administrator." });
  }

  const data = readData();

  // 1. Initialise core structures to 100% clean Slate
  data.students = [];
  data.attendance = {};
  data.fees = {};

  // 2. Add first Branch
  const mainBranchId = "br-main";
  data.branches = [
    {
      id: mainBranchId,
      name: branchName,
      location: "Main Location",
      createdAt: new Date().toISOString()
    }
  ];

  // 3. Add primary admin user assigned to the first branch
  const adminUser: User = {
    id: "usr-admin",
    fullName: adminFullName,
    username: adminUsername,
    password: adminPassword,
    role: "Administrator",
    email: adminEmail,
    branchId: mainBranchId
  };
  data.users = [adminUser];

  // 4. Update system settings
  data.settings = {
    schoolName,
    currency: "USD",
    feeAmount: 50,
    attendanceRules: "Strict Onboarding",
    systemTheme: "light",
    academicYear: "2026/2027",
    allowSelfRegistration: false,
    backupInterval: "manual",
    isSetupCompleted: true
  };

  // 5. Add audit log
  const now = new Date().toISOString();
  data.logs = [
    {
      id: "log-onboard",
      user: adminFullName,
      action: "School Launch",
      timestamp: now,
      details: `Successfully established school system: ${schoolName} with primary branch: ${branchName}`
    }
  ];

  writeData(data);
  res.status(201).json({ success: true, message: "School and administrator account setup completed successfully!" });
});

// API: Branches CRUD Management
app.get("/api/branches", (req, res) => {
  const data = readData();
  res.json(data.branches || []);
});

app.post("/api/branches", (req, res) => {
  const { name, location } = req.body;
  const requester = req.headers["x-user-fullname"] || "System Admin";

  if (!name) {
    return res.status(400).json({ error: "Magaca laanta waa qasab!" });
  }

  const data = readData();
  if (!data.branches) data.branches = [];

  const newBranch = {
    id: "br-" + Math.random().toString(36).substr(2, 9),
    name,
    location: location || "",
    createdAt: new Date().toISOString()
  };

  data.branches.push(newBranch);

  const now = new Date().toISOString();
  if (!data.logs) data.logs = [];
  data.logs.unshift({
    id: "log-" + Math.random().toString(36).substr(2, 9),
    user: requester as string,
    action: "Abuurid Laan",
    timestamp: now,
    details: `Waxaa la abuuray laanta cusub ee: ${name}`
  });

  writeData(data);
  res.status(201).json(newBranch);
});

app.put("/api/branches/:id", (req, res) => {
  const { id } = req.params;
  const { name, location } = req.body;
  const requester = req.headers["x-user-fullname"] || "System Admin";

  const data = readData();
  if (!data.branches) data.branches = [];

  const idx = data.branches.findIndex((b: any) => b.id === id);
  if (idx === -1) {
    return res.status(404).json({ error: "Laanta lama helin!" });
  }

  data.branches[idx] = {
    ...data.branches[idx],
    name: name !== undefined ? name : data.branches[idx].name,
    location: location !== undefined ? location : data.branches[idx].location
  };

  const now = new Date().toISOString();
  if (!data.logs) data.logs = [];
  data.logs.unshift({
    id: "log-" + Math.random().toString(36).substr(2, 9),
    user: requester as string,
    action: "Cusboonaysiin Laan",
    timestamp: now,
    details: `Waxaa la cusboonaysiiyay xogta laanta ${data.branches[idx].name}`
  });

  writeData(data);
  res.json(data.branches[idx]);
});

app.delete("/api/branches/:id", (req, res) => {
  const { id } = req.params;
  const requester = req.headers["x-user-fullname"] || "System Admin";

  const data = readData();
  if (!data.branches) data.branches = [];

  const branchToDelete = data.branches.find((b: any) => b.id === id);
  if (!branchToDelete) {
    return res.status(404).json({ error: "Laanta lama helin!" });
  }

  // Check if any student belongs to this branch
  const hasStudents = (data.students || []).some((s: Student) => s.branchId === id);
  if (hasStudents) {
    return res.status(400).json({ error: "Laantaan lama tirtiri karo sababtoo ah waxaa ku jira arday diiwaangashan!" });
  }

  data.branches = data.branches.filter((b: any) => b.id !== id);

  const now = new Date().toISOString();
  if (!data.logs) data.logs = [];
  data.logs.unshift({
    id: "log-" + Math.random().toString(36).substr(2, 9),
    user: requester as string,
    action: "Tirtirid Laan",
    timestamp: now,
    details: `Waxaa la tirtiray laanta ${branchToDelete.name}`
  });

  writeData(data);
  res.json({ success: true, message: "Laanta waa la tirtiray!" });
});

// API: Users/Staff CRUD Management
app.get("/api/users", (req, res) => {
  const data = readData();
  const uList = (data.users || []).map(({ password, ...u }: User) => u);
  res.json(uList);
});

app.post("/api/users", (req, res) => {
  const { fullName, username, password, role, email, branchId } = req.body;
  const requester = req.headers["x-user-fullname"] || "System Admin";

  if (!fullName || !username || !password || !role) {
    return res.status(400).json({ error: "Fadlan wada buuxi dhammaan meelaha qasabka ah!" });
  }

  const data = readData();
  if (!data.users) data.users = [];

  if (data.users.some((u: User) => u.username.toLowerCase() === username.toLowerCase())) {
    return res.status(400).json({ error: "Username-kaan wuu jiraa mar hore!" });
  }

  const firstBranch = data.branches && data.branches.length > 0 ? data.branches[0].id : "";

  const newUser: User = {
    id: "usr-" + Math.random().toString(36).substr(2, 9),
    fullName,
    username,
    password,
    role,
    email: email || "",
    branchId: branchId || firstBranch
  };

  data.users.push(newUser);

  // audit logging
  const now = new Date().toISOString();
  if (!data.logs) data.logs = [];
  data.logs.unshift({
    id: "log-" + Math.random().toString(36).substr(2, 9),
    user: requester as string,
    action: "Isticmaale Cusub",
    timestamp: now,
    details: `Waxaa la abuuray akoon cusub oo loo sameeyay ${fullName} oo leh door ${role}`
  });

  writeData(data);
  res.status(201).json({ id: newUser.id, fullName, username, role, email, branchId: newUser.branchId });
});

app.put("/api/users/:id", (req, res) => {
  const { id } = req.params;
  const { fullName, username, password, role, email, branchId } = req.body;
  const requester = req.headers["x-user-fullname"] || "System Admin";

  const data = readData();
  if (!data.users) data.users = [];

  const idx = data.users.findIndex((u: User) => u.id === id);
  if (idx === -1) {
    return res.status(404).json({ error: "Akoon-ka lama helin!" });
  }

  // Protect admin
  if (data.users[idx].username === "admin" && username !== "admin") {
    return res.status(400).json({ error: "Username-ka 'admin' ee ugu sareeya lama beddeli karo!" });
  }

  data.users[idx] = {
    ...data.users[idx],
    fullName: fullName !== undefined ? fullName : data.users[idx].fullName,
    username: username !== undefined ? username : data.users[idx].username,
    role: role !== undefined ? role : data.users[idx].role,
    email: email !== undefined ? email : data.users[idx].email,
    branchId: branchId !== undefined ? branchId : data.users[idx].branchId
  };

  if (password) {
    data.users[idx].password = password;
  }

  const now = new Date().toISOString();
  if (!data.logs) data.logs = [];
  data.logs.unshift({
    id: "log-" + Math.random().toString(36).substr(2, 9),
    user: requester as string,
    action: "Cusboonaysiin Akoon",
    timestamp: now,
    details: `Waxaa la cusboonaysiiyay akoon-ka ${data.users[idx].fullName}`
  });

  writeData(data);
  res.json({ id, fullName: data.users[idx].fullName, username: data.users[idx].username, role: data.users[idx].role, email: data.users[idx].email });
});

app.delete("/api/users/:id", (req, res) => {
  const { id } = req.params;
  const requester = req.headers["x-user-fullname"] || "System Admin";

  const data = readData();
  if (!data.users) data.users = [];

  const userToDelete = data.users.find((u: User) => u.id === id);
  if (!userToDelete) {
    return res.status(404).json({ error: "Isticmaalaha lama helin!" });
  }

  if (userToDelete.username === "admin") {
    return res.status(400).json({ error: "Ma tirtiri kartid isticmaalaha ugu sareeya (admin)!" });
  }

  data.users = data.users.filter((u: User) => u.id !== id);

  const now = new Date().toISOString();
  if (!data.logs) data.logs = [];
  data.logs.unshift({
    id: "log-" + Math.random().toString(36).substr(2, 9),
    user: requester as string,
    action: "Tirtirid Akoon",
    timestamp: now,
    details: `Waxaa la tirtiray akoonkii ${userToDelete.fullName} (${userToDelete.role})`
  });

  writeData(data);
  res.json({ success: true, message: "Isticmaalaha waa la tirtiray!" });
});

// API: Audit logs
app.get("/api/logs", (req, res) => {
  const data = readData();
  res.json(data.logs || []);
});

// API: Dashboard stats
app.get("/api/dashboard", (req, res) => {
  const { branchId } = req.query;
  const data = readData();
  let students = data.students || [];

  if (branchId) {
    students = students.filter((s: Student) => s.branchId === branchId);
  }

  const activeStudents = students.filter((s: Student) => s.status === "active").length;

  let collectedFees = 0;
  let pendingFees = 0;

  Object.entries(data.fees || {}).forEach(([sid, records]: [string, any]) => {
    const matchesBranch = !branchId || students.some((s: Student) => s.id === sid);
    if (matchesBranch) {
      records.forEach((f: FeeRecord) => {
        collectedFees += parseFloat(String(f.paidAmount || 0));
        pendingFees += parseFloat(String(f.amount || 0)) - parseFloat(String(f.paidAmount || 0));
      });
    }
  });

  // Calculate dynamic monthly revenue if data exists, otherwise fallbacks
  const monthlyRevenue = {
    months: ["Jan", "Feb", "Mar", "Apr", "May", "Jun"],
    collected: [0, 0, 0, 0, 0, collectedFees],
    pending: [0, 0, 0, 0, 0, pendingFees]
  };

  // If DB is empty, provide zero indicators but allow demo data load
  let presentCount = 0;
  let absentCount = 0;
  let lateCount = 0;
  let excusedCount = 0;

  Object.values(data.attendance || {}).forEach((dayRecords: any) => {
    dayRecords.forEach((r: AttendanceRecord) => {
      const matchesBranch = !branchId || students.some((s: Student) => s.id === r.studentId);
      if (matchesBranch) {
        if (r.status === "Present") presentCount++;
        else if (r.status === "Absent") absentCount++;
        else if (r.status === "Late") lateCount++;
        else if (r.status === "Excused") excusedCount++;
      }
    });
  });

  res.json({
    totalStudents: students.length,
    activeStudents,
    collectedFees,
    pendingFees,
    monthlyRevenue,
    attendanceDistribution: {
      present: presentCount,
      absence: absentCount,
      late: lateCount,
      excused: excusedCount
    }
  });
});

// API: Load demo data for quick system checkout/evaluation on demand
app.post("/api/settings/load-demo", (req, res) => {
  const requester = req.headers["x-user-fullname"] || "System Admin";
  const data = readData();

  // Seed default branches
  data.branches = [
    { id: "br-waaberi", name: "Laanta Waaberi", location: "Degmada Waaberi, Mogadishu", createdAt: "2026-05-10" },
    { id: "br-hodan", name: "Laanta Hodan", location: "Degmada Hodan, Mogadishu", createdAt: "2026-05-10" }
  ];

  // SOMALI Demo Data set mapped to branches
  data.students = [
    { id: "std-11", fullName: "Faisal Hassan Aden", class: "Form 4A", gender: "Male", guardianPhone: "+252615448833", status: "active", branchId: "br-waaberi", createdAt: "2026-05-10" },
    { id: "std-22", fullName: "Zahra Abdi Farah", class: "Form 4A", gender: "Female", guardianPhone: "+252615771122", status: "active", branchId: "br-waaberi", createdAt: "2026-05-11" },
    { id: "std-33", fullName: "Abdirahman Ali Warsame", class: "Form 3B", gender: "Male", guardianPhone: "+252615990088", status: "active", branchId: "br-hodan", createdAt: "2026-05-12" },
    { id: "std-44", fullName: "Nimo Mohamed Ibrahim", class: "Form 3B", gender: "Female", guardianPhone: "+252615223344", status: "inactive", branchId: "br-hodan", createdAt: "2026-05-15" },
    { id: "std-55", fullName: "Yasin Elmi Yusuf", class: "Form 2C", gender: "Male", guardianPhone: "+252615556677", status: "active", branchId: "br-waaberi", createdAt: "2026-05-20" }
  ];

  data.attendance = {
    "2026-06-10": [
      { studentId: "std-11", status: "Present", timestamp: "2026-06-10T08:00:00.000Z" },
      { studentId: "std-22", status: "Present", timestamp: "2026-06-10T08:02:00.000Z" },
      { studentId: "std-33", status: "Absent", timestamp: "2026-06-10T08:15:00.000Z" },
      { studentId: "std-55", status: "Late", timestamp: "2026-06-10T08:20:00.000Z" }
    ]
  };

  data.fees = {
    "std-11": [
      {
        id: "fee-11",
        studentId: "std-11",
        month: "June",
        year: 2026,
        amount: 50,
        paidAmount: 50,
        status: "paid",
        createdAt: "2026-06-01T10:00:00.000Z",
        updatedAt: "2026-06-02T12:00:00.000Z",
        history: [
          { action: "Qaansheegad la sameeyay (Created)", amount: 50, date: "2026-06-01T10:00:00.000Z" },
          { action: "Wadarta lacagta si buuxda u bixiyey", amount: 50, date: "2026-06-02T12:00:00.000Z" }
        ]
      }
    ],
    "std-22": [
      {
        id: "fee-22",
        studentId: "std-22",
        month: "June",
        year: 2026,
        amount: 50,
        paidAmount: 20,
        status: "partial",
        createdAt: "2026-06-01T09:00:00.000Z",
        updatedAt: "2026-06-03T11:00:00.000Z",
        history: [
          { action: "Qaansheegad la sameeyay (Created)", amount: 50, date: "2026-06-01T09:00:00.000Z" },
          { action: "Lacag qayb ah ayaa la bixiyey: 20", amount: 20, date: "2026-06-03T11:00:00.000Z" }
        ]
      }
    ],
    "std-33": [
      {
        id: "fee-33",
        studentId: "std-33",
        month: "June",
        year: 2026,
        amount: 50,
        paidAmount: 0,
        status: "unpaid",
        createdAt: "2026-06-01T09:15:00.000Z",
        updatedAt: "2026-06-01T09:15:00.000Z",
        history: [
          { action: "Qaansheegad la sameeyay (Created)", amount: 50, date: "2026-06-01T09:15:00.000Z" }
        ]
      }
    ]
  };

  if (!data.users || data.users.length === 0) {
    data.users = [
      { id: "usr-admin", fullName: "Maamulaha Sare", username: "admin", password: "123", role: "Administrator", email: "admin@dugsiga.com", branchId: "br-waaberi" }
    ];
  }

  data.settings = {
    schoolName: data.settings?.schoolName || "Dugsiga Maareynta Pro 2026",
    currency: "USD",
    feeAmount: 50,
    attendanceRules: "Strict 8:00 AM",
    systemTheme: "light",
    academicYear: "2026/2027",
    allowSelfRegistration: false,
    backupInterval: "manual",
    isSetupCompleted: true
  };

  const now = new Date().toISOString();
  if (!data.logs) data.logs = [];
  data.logs.unshift({
    id: "log-demo",
    user: requester as string,
    action: "Ku Shubida Xogta Tijaabada",
    timestamp: now,
    details: "Waxaa nidaamka lagu shubay xog tijaabo ah oo ka kooban 5 arday, lacago, iyo xaadirin."
  });

  writeData(data);
  res.json({ success: true, message: "Xogtii tijaabada ahayd si sax ah ayaa loogu shubay!" });
});

// API: Export system database JSON backup
app.get("/api/settings/backup", (req, res) => {
  const data = readData();
  res.setHeader("Content-Disposition", "attachment; filename=dugsiga_backup_" + new Date().toISOString().split("T")[0] + ".json");
  res.setHeader("Content-Type", "application/json");
  res.send(JSON.stringify(data, null, 2));
});

// API: Factory reset
app.post("/api/settings/reset", (req, res) => {
  const requester = req.headers["x-user-fullname"] || "System Admin";
  
  // Wipe database except users (so admin can still login)
  const data = readData();
  data.students = [];
  data.attendance = {};
  data.fees = {};
  data.logs = [
    {
      id: "log-reset-" + Math.random().toString(36).substr(2, 9),
      user: requester as string,
      action: "Factory Reset",
      timestamp: new Date().toISOString(),
      details: "Gabi ahaanba dhamaan xogtii ardayda, xaadirinta, iyo lacag bixinta waa la tirtiray!"
    }
  ];

  writeData(data);
  res.json({ success: true, message: "Dib-u-kicinta nidaamka si guul leh ayaa loo sameeyay!" });
});

// API: Students
app.get("/api/students", (req, res) => {
  const data = readData();
  res.json(data.students || []);
});

app.post("/api/students", (req, res) => {
  const { fullName, class: sClass, gender, guardianPhone, status, branchId } = req.body;
  const requester = req.headers["x-user-fullname"] || "System Admin";

  if (!fullName || !sClass) {
    return res.status(400).json({ error: "Magaca iyo fasalka waa qasab!" });
  }

  const data = readData();
  if (!data.students) data.students = [];

  const firstBranch = data.branches && data.branches.length > 0 ? data.branches[0].id : "";

  const newStudent: Student = {
    id: "std-" + Math.random().toString(36).substr(2, 9),
    fullName,
    class: sClass,
    gender: gender || "Male",
    guardianPhone: guardianPhone || "",
    status: status || "active",
    branchId: branchId || firstBranch,
    createdAt: new Date().toISOString().split("T")[0]
  };

  data.students.push(newStudent);

  // logging
  const now = new Date().toISOString();
  if (!data.logs) data.logs = [];
  data.logs.unshift({
    id: "log-" + Math.random().toString(36).substr(2, 9),
    user: requester as string,
    action: "Diiwaangelin Arday",
    timestamp: now,
    details: `Waxaa la diiwaangeliyay ardayga cusub ee ${fullName} (${sClass})`
  });

  writeData(data);
  res.status(201).json(newStudent);
});

app.put("/api/students/:id", (req, res) => {
  const { id } = req.params;
  const { fullName, class: sClass, gender, guardianPhone, status, branchId } = req.body;
  const requester = req.headers["x-user-fullname"] || "System Admin";

  const data = readData();
  if (!data.students) data.students = [];

  const idx = data.students.findIndex((s: Student) => s.id === id);
  if (idx === -1) {
    return res.status(404).json({ error: "Ardayga lama helin!" });
  }

  data.students[idx] = {
    ...data.students[idx],
    fullName: fullName !== undefined ? fullName : data.students[idx].fullName,
    class: sClass !== undefined ? sClass : data.students[idx].class,
    gender: gender !== undefined ? gender : data.students[idx].gender,
    guardianPhone: guardianPhone !== undefined ? guardianPhone : data.students[idx].guardianPhone,
    status: status !== undefined ? status : data.students[idx].status,
    branchId: branchId !== undefined ? branchId : data.students[idx].branchId
  };

  // logging
  const now = new Date().toISOString();
  if (!data.logs) data.logs = [];
  data.logs.unshift({
    id: "log-" + Math.random().toString(36).substr(2, 9),
    user: requester as string,
    action: "Cusboonaysiin Arday",
    timestamp: now,
    details: `Waxaa la cusboonaysiiyay xogta ardayga ${data.students[idx].fullName}`
  });

  writeData(data);
  res.json(data.students[idx]);
});

app.delete("/api/students/:id", (req, res) => {
  const { id } = req.params;
  const requester = req.headers["x-user-fullname"] || "System Admin";

  const data = readData();
  if (!data.students) data.students = [];

  const studentToDelete = data.students.find((s: Student) => s.id === id);
  if (!studentToDelete) {
    return res.status(404).json({ error: "Ardayga lama helin!" });
  }

  data.students = data.students.filter((s: Student) => s.id !== id);
  if (data.fees) delete data.fees[id];

  if (data.attendance) {
    Object.keys(data.attendance).forEach((date) => {
      data.attendance[date] = data.attendance[date].filter((a: AttendanceRecord) => a.studentId !== id);
    });
  }

  // logging
  const now = new Date().toISOString();
  if (!data.logs) data.logs = [];
  data.logs.unshift({
    id: "log-" + Math.random().toString(36).substr(2, 9),
    user: requester as string,
    action: "Tirtirid Arday",
    timestamp: now,
    details: `Waxaa la tirtiray ardayga ${studentToDelete.fullName} iyo dhamaan diiwaankiisa`
  });

  writeData(data);
  res.json({ success: true, message: "Ardayga iyo xogtiisaba waa la tirtiray!" });
});

// API: Attendance
app.get("/api/attendance", (req, res) => {
  const { date } = req.query;
  if (!date) {
    return res.status(400).json({ error: "Taariikhda waa qasab!" });
  }

  const data = readData();
  const records = (data.attendance && data.attendance[date as string]) || [];
  res.json(records);
});

app.post("/api/attendance", (req, res) => {
  const { date, records } = req.body;
  const requester = req.headers["x-user-fullname"] || "System Admin";

  if (!date || !Array.isArray(records)) {
    return res.status(400).json({ error: "Xog khaldan oo la soo gudbiyay!" });
  }

  const data = readData();
  const timestamp = new Date().toISOString();
  
  if (!data.attendance) data.attendance = {};
  data.attendance[date] = records.map((r: any) => ({
    studentId: r.studentId,
    status: r.status,
    timestamp
  }));

  // logging
  const now = new Date().toISOString();
  if (!data.logs) data.logs = [];
  data.logs.unshift({
    id: "log-" + Math.random().toString(36).substr(2, 9),
    user: requester as string,
    action: "Xaadirin la Keydiyay",
    timestamp: now,
    details: `Waxaa la sameeyay xaadirinta maalin laha ah ee taariikhda: ${date}`
  });

  writeData(data);
  res.json({ success: true, message: "Xaadirinta waa la keydiyay!" });
});

// API: Fees
app.get("/api/fees", (req, res) => {
  const data = readData();
  res.json(data.fees || {});
});

app.post("/api/fees", (req, res) => {
  const { studentId, month, year, amount, paidAmount } = req.body;
  const requester = req.headers["x-user-fullname"] || "System Admin";

  if (!studentId || !month || !year || amount === undefined) {
    return res.status(400).json({ error: "Fadlan buuxi meelaha qasabka ah!" });
  }

  const data = readData();
  if (!data.fees) data.fees = {};
  if (!data.fees[studentId]) {
    data.fees[studentId] = [];
  }

  const numericAmount = parseFloat(amount);
  const numericPaidAmount = parseFloat(paidAmount || 0);

  let status: 'paid' | 'partial' | 'unpaid' = "unpaid";
  if (numericPaidAmount >= numericAmount) {
    status = "paid";
  } else if (numericPaidAmount > 0) {
    status = "partial";
  }

  const nowString = new Date().toISOString();
  const newFee: FeeRecord = {
    id: "fee-" + Math.random().toString(36).substr(2, 9),
    studentId,
    month,
    year: parseInt(year),
    amount: numericAmount,
    paidAmount: numericPaidAmount,
    status,
    createdAt: nowString,
    updatedAt: nowString,
    history: [
      { action: "Qaansheegad la sameeyay (Created)", amount: numericAmount, date: nowString }
    ]
  };

  if (numericPaidAmount > 0) {
    newFee.history.push({
      action: `Waxaa la bixiyey qayb ka mid ah: ${numericPaidAmount}`,
      amount: numericPaidAmount,
      date: nowString
    });
  }

  data.fees[studentId].push(newFee);

  // find student name for logging
  const sName = data.students?.find((s: Student) => s.id === studentId)?.fullName || "Arday";

  // logging
  if (!data.logs) data.logs = [];
  data.logs.unshift({
    id: "log-" + Math.random().toString(36).substr(2, 9),
    user: requester as string,
    action: "Lahayn Qaansheegad",
    timestamp: nowString,
    details: `Waxaa qaansheegad lacageed loo sameeyay ${sName} ee bisha ${month}, qadarkeeduna yahay $${numericAmount}`
  });

  writeData(data);
  res.status(201).json(newFee);
});

app.put("/api/fees/:id", (req, res) => {
  const { id } = req.params;
  const { studentId, month, year, amount, paidAmount } = req.body;
  const requester = req.headers["x-user-fullname"] || "System Admin";

  const data = readData();
  if (!studentId || !data.fees || !data.fees[studentId]) {
    return res.status(404).json({ error: "Ardayga ama xiriirka lacagta lama helin!" });
  }

  const idx = data.fees[studentId].findIndex((f: FeeRecord) => f.id === id);
  if (idx === -1) {
    return res.status(404).json({ error: "Qaansheegta lama helin!" });
  }

  const currentFee = data.fees[studentId][idx];
  const numericAmount = amount !== undefined ? parseFloat(amount) : currentFee.amount;
  const numericPaidAmount = paidAmount !== undefined ? parseFloat(paidAmount) : currentFee.paidAmount;

  let status: 'paid' | 'partial' | 'unpaid' = "unpaid";
  if (numericPaidAmount >= numericAmount) {
    status = "paid";
  } else if (numericPaidAmount > 0) {
    status = "partial";
  }

  const nowString = new Date().toISOString();
  const historyUpdates = [ ...currentFee.history ];

  if (numericPaidAmount !== currentFee.paidAmount) {
    historyUpdates.push({
      action: `Lacag cusub oo la bixiyey. Wadarta guud: ${numericPaidAmount}`,
      amount: numericPaidAmount,
      date: nowString
    });
  } else {
    historyUpdates.push({
      action: "Faahfaahinta qaansheegadka waa la beddelay",
      amount: numericAmount,
      date: nowString
    });
  }

  data.fees[studentId][idx] = {
    ...currentFee,
    month: month || currentFee.month,
    year: year !== undefined ? parseInt(year) : currentFee.year,
    amount: numericAmount,
    paidAmount: numericPaidAmount,
    status,
    updatedAt: nowString,
    history: historyUpdates
  };

  const sName = data.students?.find((s: Student) => s.id === studentId)?.fullName || "Arday";

  // logging
  if (!data.logs) data.logs = [];
  data.logs.unshift({
    id: "log-" + Math.random().toString(36).substr(2, 9),
    user: requester as string,
    action: "Cusboonaysiin Lacag",
    timestamp: nowString,
    details: `Waxaa la beddelay qaansheegadkii ${sName}. Wadarta la bixiyey hadda waa $${numericPaidAmount}`
  });

  writeData(data);
  res.json(data.fees[studentId][idx]);
});

app.delete("/api/fees/:id", (req, res) => {
  const { id } = req.params;
  const { studentId } = req.query;
  const requester = req.headers["x-user-fullname"] || "System Admin";

  if (!studentId) {
    return res.status(400).json({ error: "studentId waa laga maarmaan!" });
  }

  const data = readData();
  const sIdStr = studentId as string;
  if (data.fees && data.fees[sIdStr]) {
    data.fees[sIdStr] = data.fees[sIdStr].filter((f: FeeRecord) => f.id !== id);
    
    const sName = data.students?.find((s: Student) => s.id === sIdStr)?.fullName || "Arday";
    const now = new Date().toISOString();
    if (!data.logs) data.logs = [];
    data.logs.unshift({
      id: "log-" + Math.random().toString(36).substr(2, 9),
      user: requester as string,
      action: "Tirtirid Qaansheegad",
      timestamp: now,
      details: `Waxaa la tirtiray qaansheegad lacag bixin oo u darnayd ${sName}`
    });

    writeData(data);
  }
  res.json({ success: true, message: "Qaansheegadka waa la tirtiray!" });
});

// API: Settings
app.get("/api/settings", (req, res) => {
  const data = readData();
  res.json(data.settings || defaultDB.settings);
});

app.post("/api/settings", (req, res) => {
  const { schoolName, currency, feeAmount, attendanceRules, systemTheme, academicYear, allowSelfRegistration, backupInterval } = req.body;
  const requester = req.headers["x-user-fullname"] || "System Admin";
  const data = readData();

  if (!data.settings) {
    data.settings = { ...defaultDB.settings };
  }

  data.settings = {
    schoolName: schoolName !== undefined ? schoolName : data.settings.schoolName,
    currency: currency !== undefined ? currency : data.settings.currency,
    feeAmount: feeAmount !== undefined ? parseFloat(feeAmount) : data.settings.feeAmount,
    attendanceRules: attendanceRules !== undefined ? attendanceRules : data.settings.attendanceRules,
    systemTheme: systemTheme !== undefined ? systemTheme : data.settings.systemTheme,
    academicYear: academicYear !== undefined ? academicYear : (data.settings.academicYear || "2026/2027"),
    allowSelfRegistration: allowSelfRegistration !== undefined ? allowSelfRegistration : !!data.settings.allowSelfRegistration,
    backupInterval: backupInterval !== undefined ? backupInterval : (data.settings.backupInterval || "manual")
  };

  // logging
  const now = new Date().toISOString();
  if (!data.logs) data.logs = [];
  data.logs.unshift({
    id: "log-" + Math.random().toString(36).substr(2, 9),
    user: requester as string,
    action: "Habaynta Nidaamka",
    timestamp: now,
    details: "Waxaa isbedel lagu sameeyay guud ahaan habaynta iyo dejinta nidaamka"
  });

  writeData(data);
  res.json(data.settings);
});

async function startServer() {
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa"
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://0.0.0.0:${PORT}`);
  });
}

startServer();
