export interface FileEntry {
  type: "file" | "dir" | "symlink"
  content?: string
  children?: string[]
  permissions?: string
  owner?: string
  group?: string
}

export interface DockerContainer {
  id: string
  name: string
  image: string
  status: "running" | "exited" | "paused" | "created"
  ports: string[]
  created: string
  command?: string
}

export interface DockerImage {
  id: string
  repository: string
  tag: string
  size: string
  created: string
}

export interface IptablesRule {
  chain: string
  target: string
  protocol: string
  source: string
  destination: string
  extra: string
}

export interface IptablesState {
  policy: Record<string, string>
  rules: IptablesRule[]
}

export interface NetworkInterface {
  name: string
  ip: string
  mask: string
  mac: string
  up: boolean
}

export interface LabState {
  cwd: string
  prompt: string
  hostname: string
  files: Record<string, FileEntry>
  docker: {
    images: DockerImage[]
    containers: DockerContainer[]
    networks: { name: string; driver: string; subnet: string }[]
    daemonRunning: boolean
  }
  network: {
    interfaces: NetworkInterface[]
    defaultGateway: string
    dnsServers: string[]
    iptables: IptablesState
    hosts: Record<string, string>
  }
  environment: Record<string, string>
  commandHistory: { command: string; timestamp: string; output: string }[]
  database?: {
    buffer: string
  }
  codeOutput?: string
}

export interface CommandResult {
  output: string
  state: LabState
  exitCode?: number
}

export interface StepValidation {
  type: "file_exists" | "file_contains" | "dir_exists" | "command_history" | "command_exact" | "output_contains" | "state_condition" | "docker_image" | "docker_container" | "docker_container_running" | "iptables_rule" | "custom"
  path?: string
  contains?: string
  command?: string
  condition?: (state: LabState) => boolean
  message?: string
}

export interface CheckResult {
  type: string;
  label: string;
  passed: boolean;
  error?: string;
}

export interface LabStep {
  id: string
  instruction: string
  hint: string
  validation: StepValidation[]
}

export interface LabScenarioConfig {
  initializer?: (state: LabState) => LabState
  steps: LabStep[]
}

export type Simulator = (args: string[], state: LabState) => CommandResult | { error: string }
