/**
 * Gig earnings breakdown for a delivery / pickup leg. Renders the transparent
 * payout lines a driver gets from `api.driver.legQueue` / `getLeg`:
 * `earningsBreakdown` { baseMinor, distanceMinor, surgeMinor, minTopUpMinor,
 * distanceKm } plus any `tipMinor`, totalling to `earningsMinor` (+ tip).
 *
 * Money is integer minor units → display via `formatMoney`. Zero-value lines are
 * hidden to keep the card tight; the base fare always shows.
 */
import React from "react";
import { View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useTheme } from "../lib/theme";
import { Body, Card, Heading } from "./ui";
import { formatMoney } from "../lib/format";

type Breakdown = {
  baseMinor: number;
  distanceMinor: number;
  surgeMinor: number;
  minTopUpMinor: number;
  distanceKm: number;
};

export function EarningsBreakdown({
  breakdown,
  earningsMinor,
  tipMinor = 0,
  currency,
}: {
  breakdown: Breakdown;
  earningsMinor: number;
  tipMinor?: number;
  currency: string;
}) {
  const t = useTheme();

  const Line = ({ label, value, accent }: { label: string; value: string; accent?: string }) => (
    <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center" }}>
      <Body size="bodySm" color={t.colors.text.secondary}>{label}</Body>
      <Body size="bodySm" weight="700" color={accent ?? t.colors.text.ink}>{value}</Body>
    </View>
  );

  return (
    <Card style={{ gap: 10 }}>
      <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
        <Ionicons name="cash-outline" size={18} color={t.colors.accent.plum} />
        <Heading level={3} style={{ flex: 1 }}>Earnings breakdown</Heading>
      </View>

      <Line label="Base fare" value={formatMoney(breakdown.baseMinor, currency)} />
      {breakdown.distanceMinor > 0 ? (
        <Line label={`Distance (${breakdown.distanceKm} km)`} value={formatMoney(breakdown.distanceMinor, currency)} />
      ) : null}
      {breakdown.surgeMinor > 0 ? (
        <Line label="Surge" value={formatMoney(breakdown.surgeMinor, currency)} accent={t.colors.success.text} />
      ) : null}
      {breakdown.minTopUpMinor > 0 ? (
        <Line label="Minimum top-up" value={formatMoney(breakdown.minTopUpMinor, currency)} />
      ) : null}

      <View style={{ height: 1, backgroundColor: t.colors.surface.muted }} />
      <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center" }}>
        <Body weight="800" color={t.colors.text.ink}>Leg payout</Body>
        <Heading level={3} color={t.colors.text.ink}>{formatMoney(earningsMinor, currency)}</Heading>
      </View>

      {tipMinor > 0 ? (
        <>
          <Line label="Customer tip" value={formatMoney(tipMinor, currency)} accent={t.colors.success.text} />
          <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center" }}>
            <Body weight="800" color={t.colors.text.ink}>Total with tip</Body>
            <Heading level={3} color={t.colors.text.ink}>{formatMoney(earningsMinor + tipMinor, currency)}</Heading>
          </View>
        </>
      ) : null}
    </Card>
  );
}
