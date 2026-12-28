import { Grid } from "antd";

/** Màn hẹp dưới 992: menu trái không còn chỗ đứng. */
export const useNarrowScreen = (): boolean => Grid.useBreakpoint().lg === false && window.innerWidth < 992;
