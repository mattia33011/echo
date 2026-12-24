export type Increment = 'PATCH' | 'MINOR' | 'MAJOR';

export function nextVersion(current: string, increment: Increment): string {
  const [major = 0, minor = 0, patch = 0] = current.split('.').map((n) => parseInt(n, 10) || 0);
  switch (increment) {
    case 'PATCH':
      return `${major}.${minor}.${patch + 1}`;
    case 'MINOR':
      return `${major}.${minor + 1}.0`;
    case 'MAJOR':
      return `${major + 1}.0.0`;
  }
}
