import type { ContainerResponse } from "@/types/containers/container.dto";

/** DUP-05: the domain name for a container is the backend DTO; no second copy of its fields. */
export type Container = ContainerResponse;
