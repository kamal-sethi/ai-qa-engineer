export interface HealthStatus {
  message: string;
}

export function getHealthStatus(): HealthStatus {
  return {
    message: "AI QA Engineer API is running",
  };
}
