import { render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it } from "vitest";

import { TripMileageSummary } from "@/components/trips/show/TripMileageSummary";
import { setTestLocale } from "@/tests/testLocale";
import { formatTripDistanceKm } from "@/utils/trips/tripDisplay";

describe("TripMileageSummary", () => {
  beforeEach(async () => {
    await setTestLocale("vi");
  });

  it("renders 4 separate mileage metrics converted to km when provided", () => {
    render(
      <TripMileageSummary
        plannedDistanceMiles={500.5}
        actualDistanceMiles={520.25}
        loadedMiles={480}
        emptyMiles={40.25}
      />,
    );

    expect(screen.getByTestId("mileage-planned")).toHaveTextContent(
      formatTripDistanceKm(500.5, "vi-VN"),
    );
    expect(screen.getByTestId("mileage-actual")).toHaveTextContent(
      formatTripDistanceKm(520.25, "vi-VN"),
    );
    expect(screen.getByTestId("mileage-loaded")).toHaveTextContent(
      formatTripDistanceKm(480, "vi-VN"),
    );
    expect(screen.getByTestId("mileage-empty")).toHaveTextContent(
      formatTripDistanceKm(40.25, "vi-VN"),
    );
  });

  it("displays the localized unavailable state and does NOT convert null or undefined mileage to 0", () => {
    render(
      <TripMileageSummary
        plannedDistanceMiles={null}
        actualDistanceMiles={undefined}
        loadedMiles={null}
        emptyMiles={undefined}
      />,
    );

    const planned = screen.getByTestId("mileage-planned");
    const actual = screen.getByTestId("mileage-actual");
    const loaded = screen.getByTestId("mileage-loaded");
    const empty = screen.getByTestId("mileage-empty");

    expect(planned).toHaveTextContent("Chưa có dữ liệu");
    expect(planned).not.toHaveTextContent("0 km");

    expect(actual).toHaveTextContent("Chưa có dữ liệu");
    expect(actual).not.toHaveTextContent("0 km");

    expect(loaded).toHaveTextContent("Chưa có dữ liệu");
    expect(loaded).not.toHaveTextContent("0 km");

    expect(empty).toHaveTextContent("Chưa có dữ liệu");
    expect(empty).not.toHaveTextContent("0 km");
  });

  it("renders legacy route distance separately in km without relabeling it as actual distance", () => {
    render(
      <TripMileageSummary
        actualDistanceMiles={null}
        legacyTotalDistance={450}
      />,
    );

    expect(screen.getByTestId("mileage-actual")).toHaveTextContent("Chưa có dữ liệu");
    expect(screen.getByText(formatTripDistanceKm(450, "vi-VN"))).toBeInTheDocument();
  });
});
