import type { LoadResponse } from "@/types/loads/load.dto";

/** DUP-05: the domain name for a load is the backend DTO; no second copy of its fields. */
export type Load = LoadResponse;
