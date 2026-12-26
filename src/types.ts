export type Severity = 'error' | 'warning';

export interface Finding {
  rule: string;
  severity: Severity;
  file: string;
  message: string;
  suggestion: string;
}

export interface Project {
  root: string;
  manifest: Record<string, unknown>;
  files: string[];
  read(file: string): Promise<string>;
  exists(file: string): Promise<boolean>;
}

export interface Rule {
  id: string;
  run(project: Project): Promise<Finding[]>;
}
