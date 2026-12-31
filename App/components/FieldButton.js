// components/FieldButton.js
import React, { useRef } from "react";
import {
  TouchableOpacity,
  Text,
  StyleSheet,
  ActivityIndicator,
  Animated,
  View,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { colors, radii, spacing, fieldMode, typography, elevation } from "../constants/theme";

/**
 * FieldButton: Field-mode ergonomic control
 * Engineered for outdoor ring/cage conditions under bright sunlight:
 * - Oversized touch targets (56pt minimum, 68pt primary)
 * - High-contrast pairings
 * - Animated scale tap confirmation
 * - Explicit loading/success/error visual feedback
 */
export const FieldButton = ({
  title,
  subtitle,
  icon,
  onPress,
  variant = "primary", // 'primary' | 'secondary' | 'accent' | 'danger' | 'ghost'
  size = "large", // 'regular' (56pt) | 'large' (68pt)
  loading = false,
  success = false,
  error = false,
  disabled = false,
  style,
  textStyle,
  fullWidth = true,
}) => {
  const scaleAnim = useRef(new Animated.Value(1)).current;

  const handlePressIn = () => {
    Animated.spring(scaleAnim, {
      toValue: 0.96,
      useNativeDriver: true,
      speed: 40,
      bounciness: 4,
    }).start();
  };

  const handlePressOut = () => {
    Animated.spring(scaleAnim, {
      toValue: 1,
      useNativeDriver: true,
      speed: 30,
      bounciness: 6,
    }).start();
  };

  const getBackgroundColor = () => {
    if (disabled) return colors.surfaceElevated;
    if (success) return colors.success;
    if (error) return colors.danger;
    switch (variant) {
      case "accent":
        return colors.cyan;
      case "secondary":
        return colors.surfaceElevated;
      case "danger":
        return colors.danger;
      case "ghost":
        return "transparent";
      case "primary":
      default:
        return colors.primary;
    }
  };

  const getTextColor = () => {
    if (disabled) return colors.textMuted;
    if (variant === "accent") return colors.textInverse;
    if (variant === "ghost") return colors.cyan;
    return colors.textOnPrimary;
  };

  const minHeight = size === "large" ? fieldMode.largeTouchTarget : fieldMode.minTouchTarget;

  return (
    <Animated.View style={[{ transform: [{ scale: scaleAnim }] }, fullWidth && { width: "100%" }]}>
      <TouchableOpacity
        activeOpacity={fieldMode.touchActiveOpacity}
        onPressIn={handlePressIn}
        onPressOut={handlePressOut}
        onPress={onPress}
        disabled={disabled || loading}
        style={[
          styles.button,
          {
            backgroundColor: getBackgroundColor(),
            minHeight,
            borderColor:
              variant === "ghost"
                ? colors.cardBorder
                : variant === "secondary"
                ? colors.cardBorder
                : "transparent",
            borderWidth: variant === "ghost" || variant === "secondary" ? 1.5 : 0,
          },
          variant === "primary" && elevation.fieldButton,
          style,
        ]}
      >
        {loading ? (
          <ActivityIndicator color={getTextColor()} size="small" />
        ) : success ? (
          <View style={styles.contentRow}>
            <Ionicons name="checkmark-circle" size={24} color={getTextColor()} style={styles.icon} />
            <Text style={[styles.text, { color: getTextColor() }, textStyle]}>Saved</Text>
          </View>
        ) : error ? (
          <View style={styles.contentRow}>
            <Ionicons name="alert-circle" size={24} color={getTextColor()} style={styles.icon} />
            <Text style={[styles.text, { color: getTextColor() }, textStyle]}>Error</Text>
          </View>
        ) : (
          <View style={styles.contentRow}>
            {icon && (
              <Ionicons
                name={icon}
                size={size === "large" ? 22 : 18}
                color={getTextColor()}
                style={styles.icon}
              />
            )}
            <View style={styles.labelContainer}>
              <Text style={[styles.text, { color: getTextColor() }, textStyle]}>{title}</Text>
              {subtitle && (
                <Text style={[styles.subtitle, { color: getTextColor(), opacity: 0.8 }]}>
                  {subtitle}
                </Text>
              )}
            </View>
          </View>
        )}
      </TouchableOpacity>
    </Animated.View>
  );
};

const styles = StyleSheet.create({
  button: {
    borderRadius: radii.xl,
    paddingHorizontal: spacing.xl,
    paddingVertical: spacing.md,
    alignItems: "center",
    justifyContent: "center",
    marginVertical: spacing.xs,
  },
  contentRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
  },
  icon: {
    marginRight: spacing.md,
  },
  labelContainer: {
    alignItems: "center",
  },
  text: {
    fontSize: typography.sizes.md,
    fontWeight: typography.weights.bold,
    letterSpacing: 0.3,
  },
  subtitle: {
    fontSize: typography.sizes.xxs,
    fontWeight: typography.weights.medium,
    marginTop: 2,
  },
});

export default FieldButton;
