import { useQuery } from "@tanstack/react-query";
import { customFetch } from "./custom-fetch";
import type { CpuEntry, GpuEntry } from "./generated/api.schemas";

export interface LaptopCpuList {
  intel: CpuEntry[];
  amd: CpuEntry[];
}

export interface LaptopGpuList {
  nvidia: GpuEntry[];
  amd: GpuEntry[];
}

export const getLaptopCpusUrl = () => "/api/hardware/laptop-cpus";
export const getLaptopGpusUrl = () => "/api/hardware/laptop-gpus";

export const getLaptopCpus = () =>
  customFetch<LaptopCpuList>(getLaptopCpusUrl(), { method: "GET" });

export const getLaptopGpus = () =>
  customFetch<LaptopGpuList>(getLaptopGpusUrl(), { method: "GET" });

export const LAPTOP_CPUS_QUERY_KEY = ["hardware", "laptop-cpus"] as const;
export const LAPTOP_GPUS_QUERY_KEY = ["hardware", "laptop-gpus"] as const;

export function useGetLaptopCpus() {
  return useQuery({
    queryKey: LAPTOP_CPUS_QUERY_KEY,
    queryFn: () => getLaptopCpus(),
    staleTime: Infinity,
  });
}

export function useGetLaptopGpus() {
  return useQuery({
    queryKey: LAPTOP_GPUS_QUERY_KEY,
    queryFn: () => getLaptopGpus(),
    staleTime: Infinity,
  });
}
