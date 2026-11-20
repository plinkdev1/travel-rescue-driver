import React from "react";
import { Pressable, ScrollView, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import { useQuery } from "convex/react";
import { api } from "../../lib/api";
import { useTheme } from "../../lib/theme";
import { useT } from "../../lib/i18n";
import { LoadingBlock } from "../../components/Gate";
import { Header } from "../../components/Header";
import { Body, Card, Heading, Pill } from "../../components/ui";
import { formatMoney, LEG_LABEL } from "../../lib/format";

/**
 * The signed-in driver's legs: the ones they have taken, and open legs they are
 * approved to take. The backend decides the list from the session; an open leg
 * shows only the area it goes to until it is accepted.
 */
export default function Queue() {
  const t = useTheme();
  const { t: tr } = useT();
  const router = useRouter();
  const legs = useQuery(api.driver.legQueue, {});

  return (
    <View style={{ flex: 1, backgroundColor: t.colors.surface.page }}>
      <Header active="queue" />
      <ScrollView contentContainerStyle={{ padding: 20, paddingBottom: 40 }} showsVerticalScrollIndicator={false}>
        <Heading level={1} style={{ marginBottom: 4 }}>{tr("availableLegs")}</Heading>
        <Body style={{ marginBottom: 16 }}>Deliveries and return pickups near you. Tap to view.</Body>
        {legs === undefined ? (
          <LoadingBlock />
        ) : legs.length === 0 ? (
          <Card style={{ alignItems: "center", paddingVertical: 40, gap: 8 }}>
            <Ionicons name="checkmark-done" size={40} color={t.colors.success.text} />
            <Heading level={3}>No legs right now</Heading>
            <Body>Check back shortly.</Body>
          </Card>
        ) : (
          <View style={{ gap: 14 }}>
            {legs.map((l) => (
              <Pressable key={l._id} onPress={() => router.push(`/job/${l._id}`)} accessibilityRole="link">
                <Card style={{ gap: 10 }}>
                  <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center" }}>
                    <Pill label={LEG_LABEL[l.legType]} icon={l.legType === "delivery" ? "arrow-up-circle-outline" : "arrow-down-circle-outline"} bg={t.colors.surface.lavender} color={t.colors.brand.primary} />
                    {l.assignedToMe ? <Pill label="You" bg={t.colors.accent.plumOnLavTile} color={t.colors.accent.plum} /> : null}
                    {l.offer ? <Pill label="Open" icon="hand-left-outline" bg={t.colors.success.pillBg} color={t.colors.success.pillText} /> : null}
                  </View>
                  <Heading level={3}>{l.customerName ? `${l.tierName} · ${l.customerName}` : l.tierName}</Heading>
                  <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
                    <Ionicons name="location-outline" size={16} color={t.colors.text.secondary} />
                    <Body size="bodySm" numberOfLines={1} style={{ flex: 1 }}>{l.addressFormatted ?? ""}</Body>
                    {l.offer ? <Body size="caption">{tr("wk_areaOnly")}</Body> : null}
                  </View>
                  <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center" }}>
                    <Body size="bodySm">Earns · {l.earningsBreakdown.distanceKm} km</Body>
                    <Heading level={3} color={t.colors.text.ink}>{formatMoney(l.earningsMinor, l.currency)}</Heading>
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
