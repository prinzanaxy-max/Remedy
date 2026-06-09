#!/usr/bin/env node
/**
 * seed-users — registers 50 realistic test students across all faculties,
 * completes their profiles, and enrolls Social Sciences students in courses.
 *
 * Uses the same API the frontend uses. Turnstile is bypassed by omitting
 * the x-client-platform header (the check only fires for web clients).
 *
 * Usage:
 *   npx tsx scripts/seed-users.ts
 *
 * Environment variables:
 *   REMEDY_API_URL   full backend base URL (default: https://api.remedy.codes/api/v1)
 *   SEED_PASSWORD    password for all seeded accounts (default: SeedPass123!)
 *   SEED_DELAY_MS    ms to wait between registrations (default: 300)
 */

const API      = process.env.REMEDY_API_URL  ?? 'https://api.remedy.codes/api/v1';
const PASSWORD = process.env.SEED_PASSWORD   ?? 'SeedPass123!';
const DELAY    = Number(process.env.SEED_DELAY_MS ?? 300);
const COLLEGE  = 'College Of Humanities And Social Sciences';

// ── ANSI helpers ──────────────────────────────────────────────────────────────
const G = (s: string) => `\x1b[32m${s}\x1b[0m`;
const Y = (s: string) => `\x1b[33m${s}\x1b[0m`;
const D = (s: string) => `\x1b[90m${s}\x1b[0m`;
const SEP = '─'.repeat(64);

// ── Faculty → programs map (mirrors frontend FACULTY_PROGRAMS) ────────────────
const PROGRAMS: Record<string, string[]> = {
  'School of Business': [
    'BSc. Accounting Banking and Finance',
    'BSc. Human Resource Management',
    'BSc. Marketing and International Business',
    'BSc. Hospitality and Tourism Management',
    'BSc. Logistics and Supply Chain Management/Business Information Technology',
  ],
  'Faculty of Social Sciences': [
    'BA. Economics',
    'BA English',
    'BA. Sociology',
    'BA Geography & Rural Development',
    'BA History',
    'BA. Political Studies',
    'BA. Linguistics',
    'BA. Modern Languages (French)',
    'BA. Modern Languages (Akan)',
    'BA. Media and Communication Studies',
    'BA. Social Work',
    'BA. Religious Studies',
  ],
  'Faculty of Law': ['LLB Law'],
};

const SS_COURSES = [
  'AFS 171', 'CSM 183', 'ENGL 157',
  'GEOG 151', 'GEOG 153', 'GEOG 155',
  'POL 151', 'POL 155', 'STAT 153',
] as const;

// ── Student profiles ──────────────────────────────────────────────────────────
// 25 Social Sciences, 15 Business, 10 Law = 50 total
// Names drawn from common Ghanaian given/family names.

const FIRST = [
  'Kwame','Ama','Kofi','Abena','Yaw','Akua','Kweku','Efua','Kojo','Adjoa',
  'Nana','Esi','Kwabena','Akosua','Kwesi','Adwoa','Fiifi','Nhyira','Afua','Kwadwo',
  'Maame','Boateng','Serwaa','Berko','Asante','Frema','Mensah','Araba','Nkrumah','Owusu',
];

const LAST = [
  'Mensah','Asante','Osei','Boateng','Agyei','Owusu','Amponsah','Darko','Appiah','Amoah',
  'Bonsu','Frimpong','Antwi','Acheampong','Gyasi','Sarkodie','Nyarko','Ofori','Tetteh','Baah',
  'Yeboah','Danso','Agyemang','Opoku','Sarpong','Quaye','Ahiagbe','Nkansah','Adusei','Asiedu',
];

interface SeedUser {
  n: number;
  fullName: string;
  faculty: string;
  program: string;
  semester: 'Semester 1' | 'Semester 2';
}

function buildUsers(): SeedUser[] {
  const users: SeedUser[] = [];
  let n = 1;

  const pick = <T>(arr: T[]) => arr[Math.floor(Math.random() * arr.length)];
  const sem = (): 'Semester 1' | 'Semester 2' => (n % 2 === 0 ? 'Semester 1' : 'Semester 2');

  // 25 Social Sciences
  for (let i = 0; i < 25; i++, n++) {
    users.push({
      n, semester: sem(),
      fullName: `${pick(FIRST)} ${pick(LAST)}`,
      faculty: 'Faculty of Social Sciences',
      program: PROGRAMS['Faculty of Social Sciences'][i % PROGRAMS['Faculty of Social Sciences'].length],
    });
  }

  // 15 School of Business
  for (let i = 0; i < 15; i++, n++) {
    users.push({
      n, semester: sem(),
      fullName: `${pick(FIRST)} ${pick(LAST)}`,
      faculty: 'School of Business',
      program: PROGRAMS['School of Business'][i % PROGRAMS['School of Business'].length],
    });
  };

  // 10 Faculty of Law
  for (let i = 0; i < 10; i++, n++) {
    users.push({
      n, semester: sem(),
      fullName: `${pick(FIRST)} ${pick(LAST)}`,
      faculty: 'Faculty of Law',
      program: 'LLB Law',
    });
  }

  return users;
}

// ── HTTP helpers ──────────────────────────────────────────────────────────────
type JsonBody = Record<string, unknown>;

async function post(path: string, body: JsonBody, token?: string) {
  const headers: Record<string, string> = { 'Content-Type': 'application/json' };
  if (token) headers['Authorization'] = `Bearer ${token}`;
  // Note: no x-client-platform header → turnstile check is skipped server-side
  const res = await fetch(`${API}${path}`, {
    method: 'POST',
    headers,
    body: JSON.stringify(body),
  });
  const data = await res.json();
  if (!res.ok) throw Object.assign(new Error((data as any).message ?? res.statusText), { status: res.status, data });
  return data as JsonBody;
}

const sleep = (ms: number) => new Promise(r => setTimeout(r, ms));

// ── Main ──────────────────────────────────────────────────────────────────────

console.log(`\n${SEP}`);
console.log(` seed-users  →  ${API}`);
console.log(SEP);
console.log(D(` 50 users · delay ${DELAY}ms · password ${PASSWORD}\n`));

const users = buildUsers();
let ok = 0, failed = 0;
const errors: { n: number; email: string; error: string }[] = [];

for (const u of users) {
  const email = `seed.user${String(u.n).padStart(2, '0')}@student.knust.edu.gh`;
  const tag   = D(`[${String(u.n).padStart(2, '0')}/50]`);
  const label = `${u.fullName} · ${u.faculty.replace('Faculty of ', '').replace('School of ', '')}`;

  try {
    // 1. Register
    // turnstileToken must satisfy z.string().min(1) in the schema even though the
    // controller only validates it against Cloudflare when x-client-platform=web.
    const reg = await post('/auth/register', { email, password: PASSWORD, turnstileToken: 'BYPASS_FOR_DEV' }) as any;
    const token: string = reg.accessToken;

    // 2. Complete profile
    await post('/auth/register/complete-profile', {
      fullName: u.fullName,
      faculty:  u.faculty,
      program:  u.program,
      semester: u.semester,
      college:  COLLEGE,
      level:    'Level 100',
    }, token);

    // 3. Enroll in Social Sciences courses (required for SS students to appear in course rankings)
    if (u.faculty === 'Faculty of Social Sciences') {
      // Enroll in all 9 courses — gives full course-ranking coverage
      await post('/auth/enroll-social-sciences', { selectedCourses: SS_COURSES }, token);
    }

    console.log(`  ${tag} ${G('✓')} ${label}`);
    ok++;
  } catch (err: unknown) {
    const msg = (err instanceof Error ? err.message : String(err));
    const status = (err as any).status ?? '';
    const detail = status === 400 && msg.includes('already') ? 'already exists' : msg;
    console.log(`  ${tag} ${Y('!')} ${label} ${D(`— ${detail}`)}`);
    errors.push({ n: u.n, email, error: detail });
    failed++;
  }

  if (u.n < 50) await sleep(DELAY);
}

// ── Summary ───────────────────────────────────────────────────────────────────
console.log(`\n${SEP}`);
console.log(` Done: ${G(`${ok} created`)}  ${failed > 0 ? Y(`${failed} skipped`) : ''}`);
if (errors.length > 0) {
  console.log(D('\n Skipped:'));
  for (const e of errors) {
    console.log(D(`   seed.user${String(e.n).padStart(2,'0')}@student.knust.edu.gh — ${e.error}`));
  }
}
console.log(`\n ${D('Emails:  seed.user01@student.knust.edu.gh … seed.user50@student.knust.edu.gh')}`);
console.log(` ${D(`Password: ${PASSWORD}`)}`);
console.log(`${SEP}\n`);

export {};