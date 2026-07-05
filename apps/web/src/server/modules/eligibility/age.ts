export function calculateAgeUtc(birthDate: Date, now = new Date()): number {
  const birthYear = birthDate.getUTCFullYear();
  const birthMonth = birthDate.getUTCMonth();
  const birthDay = birthDate.getUTCDate();

  const nowYear = now.getUTCFullYear();
  const nowMonth = now.getUTCMonth();
  const nowDay = now.getUTCDate();

  let age = nowYear - birthYear;
  if (nowMonth < birthMonth || (nowMonth === birthMonth && nowDay < birthDay)) {
    age -= 1;
  }

  return age;
}

export function isAgeEligible(
  birthDate: Date,
  minAge: number,
  now = new Date(),
): boolean {
  if (minAge < 1) {
    return false;
  }
  return calculateAgeUtc(birthDate, now) >= minAge;
}

export function parseDateOfBirth(value: string): Date {
  const parsed = new Date(`${value}T00:00:00.000Z`);
  if (Number.isNaN(parsed.getTime())) {
    throw new Error("Invalid dateOfBirth");
  }
  return parsed;
}
