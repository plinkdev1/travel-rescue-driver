import React from "react";
import { Pressable, ScrollView, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import { useQuery } from "convex/react";
import { api } from "../lib/api";
import { useTheme } from "../lib/theme";
import { useT } from "../lib/i18n";
import { useMe } from "../lib/session";
import { Header } from "../components/Header";
import { Body, Card, Heading, Pill } from "../components/ui";
import { formatMoney, LEG_LABEL } from "../lib/format";

export default function Queue() {
  const t = useTheme();
  const { t: tr } = useT();
  const router = useRouter();
  const driver = useMe();
  const legs = useQuery(api.driver.legQueue, driver ? { driverId: driver._id } : {});

  return (
    <View style={{ flex: 1, backgroundColor: t.colors.surface.page }}>
      <Header active="queue" />
      <ScrollView contentContainerStyle={{ padding: 20, paddingBottom: 40 }} showsVerticalScrollIndicator={false}>
        <Heading level={1} style={{ marginBottom: 4 }}>{tr("availableLegs")}</Heading>
        <Body style={{ marginBottom: 16 }}>Deliveries and return pickups near you. Tap to view.</Body>
        {legs === undefined ? (
          <Body>Loading…</Body>
        ) : legs.length === 0 ? (
          <Card style={{ alignItems: "center", paddingVertical: 40, gap: 8 }}>
            <Ionicons name="checkmark-done" size={40} color={t.colors.success.text} />
            <Heading level={3}>No legs right now</Heading>
            <Body>Check back shortly.</Body>
          </Card>
        ) : (
          <View style={{ gap: 14 }}>
            {legs.map((l: any) => (
              <Pressable key={l._id} onPress={() => router.push(`/job/${l._id}`)}>
                <Card style={{ gap: 10 }}>
                  <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center" }}>
                    <Pill label={LEG_LABEL[l.legType] ?? l.legType} icon={l.legType === "delivery" ? "arrow-up-circle-outline" : "arrow-down-circle-outline"} bg={t.colors.surface.lavender} color={t.colors.brand.primary} />
                    {l.assignedToMe ? <Pill label="You" bg={t.colors.accent.plumOnLavTile} color={t.colors.accent.plum} /> : null}
                  </View>
                  <Heading level={3}>{l.tierName} · {l.customerName}</Heading>
                  <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
                    <Ionicons name="location-outline" size={16} color={t.colors.text.secondary} />
                    <Body size="bodySm" numberOfLines={1} style={{ flex: 1 }}>{l.addressFormatted}</Body>
                  </View>
                  <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "flex-end" }}>
                    <View style={{ flex: 1 }}>
                      <Body size="bodySm">Earns</Body>
                      {l.earningsBreakdown ? (
                        <Body size="caption" color={t.colors.text.secondary}>
                          {formatMoney(l.earningsBreakdown.baseMinor, l.currency)} base
                          {l.earningsBreakdown.distanceMinor > 0 ? ` · ${formatMoney(l.earningsBreakdown.distanceMinor, l.currency)} · ${l.earningsBreakdown.distanceKm} km` : ""}
                          {l.earningsBreakdown.surgeMinor > 0 ? " · surge" : ""}
                        </Body>
                      ) : null}
                    </View>
                    <View style={{ alignItems: "flex-end" }}>
                      <Heading level={3} color={t.colors.text.ink}>{formatMoney(l.earningsMinor, l.currency)}</Heading>
                      {l.tipMinor > 0 ? (
                        <Pill label={`+ ${formatMoney(l.tipMinor, l.currency)} tip`} bg={t.colors.success.pillBg} color={t.colors.success.pillText} />
                      ) : null}
                    </View>
                  </View>
                </Card>
              </Pressable>
            ))}
          </View>
        )}
      </ScrollView>
    </View>
  );
}
