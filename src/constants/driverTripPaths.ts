import { routes } from "@/constants/routes";

/** Các màn bên trong một link chuyến. */
export const driverTripPaths = (token: string) => {
  const home = routes.driverTrip.replace(":token", encodeURIComponent(token));
  const stop = (stopId: string) => `${home}/stops/${encodeURIComponent(stopId)}`;
  return { home, incident: `${home}/incident`, proof: (stopId: string) => `${stop(stopId)}/proof`, stop };
};
