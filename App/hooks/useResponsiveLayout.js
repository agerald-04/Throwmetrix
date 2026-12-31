// hooks/useResponsiveLayout.js
import { useWindowDimensions } from "react-native";
import { spacing } from "../constants/theme";

/**
 * Responsive Bento Grid hook
 * Calculates columns, breakpoints, and modular card widths
 * supporting mobile portrait, tablet, and desktop viewports.
 */
export const useResponsiveLayout = () => {
  const { width, height } = useWindowDimensions();

  const isPhone = width < 768;
  const isTablet = width >= 768 && width < 1024;
  const isDesktop = width >= 1024;

  const columns = isPhone ? 1 : isTablet ? 2 : 3;
  const gap = isPhone ? spacing.md : spacing.base;

  /**
   * Calculates width for a Bento card spanning 1 or multiple columns
   * @param {number} span - Number of columns to span (1, 2, or total columns)
   * @param {number} containerPadding - Horizontal padding of the screen
   */
  const getCardWidth = (span = 1, containerPadding = spacing.base * 2) => {
    if (isPhone || span >= columns) {
      return "100%";
    }
    const usableWidth = width - containerPadding - gap * (columns - 1);
    const colWidth = usableWidth / columns;
    return colWidth * span + gap * (span - 1);
  };

  return {
    width,
    height,
    isPhone,
    isTablet,
    isDesktop,
    columns,
    gap,
    getCardWidth,
  };
};

export default useResponsiveLayout;
