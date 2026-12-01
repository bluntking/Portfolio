export const contactInfo = {
  name: 'Sahil Gupta',
  role: 'PGDM Candidate · Great Lakes Institute of Management, Chennai',
  email: 'sahilgupta270103@gmail.com',
  secondaryEmail: 'sahilgupta.dm282061@greatlakes.edu.in',
  linkedinUrl: 'https://www.linkedin.com/in/sahil-gupta-537b1221b/',
  linkedinLabel: 'linkedin.com/in/sahil-gupta-537b1221b',
  githubUrl: 'https://github.com/bluntking/',
  githubLabel: 'github.com/bluntking',
  location: 'Chennai / Ghaziabad, India',
  resumeDriveFileId: '1Cl_-ii8FVty4xK5nYSqcyekaAqD7080W',
} as const;

export function getResumeUrl(): string | null {
  const id = contactInfo.resumeDriveFileId;
  if (!id || id.startsWith('REPLACE_WITH_')) {
    return null;
  }
  return `https://drive.google.com/file/d/${id}/view`;
}
