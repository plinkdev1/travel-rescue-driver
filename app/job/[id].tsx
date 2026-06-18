import React, { useState } from "react";
import { Linking, Pressable, ScrollView, TextInput, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useLocalSearchParams, useRouter } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useMutation, useQuery } from "convex/react";
import { api } from "../../lib/api";
import { useTheme } from "../../lib/theme";
import { useMe } from "../../lib/session";
import { Body, Button, Card, Heading, IconButton, Pill } from "../../components/ui";
import MapView from "../../components/Map/MapView";
import { EarningsBreakdown } from "../../components/EarningsBreakdown";
import { formatMoney, LEG_LABEL, STATUS_LABEL } from "../../lib/format";
import { useAppStore } from "../../store/appStore";

export default function Leg() {
  const t = useTheme();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { id } = useLocalSearchParams<{ id: string }>();
  const leg = useQuery(api.driver.getLeg, { reservationId: id });
  const driver = useMe();
  const chat = useQuery(api.chat.byReservation, { reservationId: id });
  const accept = useMutation(api.driver.acceptLeg);
  const complete = useMutation(api.driver.completeLeg);
  const broadcast = useMutation(api.partner.broadcastLocation);
  const send = useMutation(api.chat.send);
  const mapsProvider = useAppStore((s) => s.mapsProvider);
  const [msg, setMsg] = useState("");
  const [done, setDone] = useState(false);
  const [sealOk, setSealOk] = useState(false);

  if (leg === undefined) return <View style={{ flex: 1, backgroundColor: t.colors.surface.lavender }} />;
  const driverId = driver?._id;
  const dest = leg.destination;

  const navigate = () => {
    if (!dest) return;
    const url = mapsProvider === "waze" ? `https://waze.com/ul?ll=${dest.lat},${dest.lng}&navigate=yes` : `https://www.google.com/maps/dir/?api=1&destination=${dest.lat},${dest.lng}`;
    Linking.openURL(url);
  };
  const doAccept = () => driverId && accept({ actorDriverId: driverId, reservationId: id });
  const doComplete = async () => { if (!driverId) return; await complete({ actorDriverId: driverId, reservationId: id }); setDone(true); };
  const doBroadcast = () => { if (!driverId || !dest) return; broadcast({ actorAgentId: driverId, reservationId: id, geo: { lat: dest.lat + 0.003, lng: dest.lng + 0.002 }, heading: 90 }); };
  const sendMsg = () => { if (!driverId || !msg.trim()) return; send({ actorUserId: driverId, reservationId: id, body: msg.trim() }); setMsg(""); };

  return (
    <View style={{ flex: 1, backgroundColor: t.colors.surface.page }}>
      <View style={{ paddingTop: insets.top + 10, paddingHorizontal: 16, paddingBottom: 10, flexDirection: "row", alignItems: "center", gap: 12 }}>
        <IconButton icon="arrow-back" onPress={() => router.back()} border={t.colors.surface.muted} />
        <Heading level={2}>{LEG_LABEL[leg.legType] ?? "Leg"}</Heading>
      </View>

      <ScrollView contentContainerStyle={{ padding: 20, paddingBottom: 40, gap: 16 }} showsVerticalScrollIndicator={false}>
        <View style={{ gap: 8 }}>
          <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center" }}>
            <Pill label={STATUS_LABEL[leg.status] ?? leg.status} bg={t.colors.surface.lavender} color={t.colors.brand.primary} />
            <Heading level={3}>{formatMoney(leg.earningsMinor, leg.currency)}</Heading>
          </View>
          <Heading level={1}>{leg.tierName}</Heading>
          <Body size="bodyLg">{leg.customerName}</Body>
        </View>

        {/* Transparent gig pay — why this leg earns what it does, plus any tip. */}
        {leg.earningsBreakdown ? (
          <EarningsBreakdown
            breakdown={leg.earningsBreakdown}
            earningsMinor={leg.earningsMinor}
            tipMinor={leg.tipMinor}
            currency={leg.currency}
          />
        ) : null}

        {/* Courier sealed-custody discipline (Revision v2) — couriers move sealed
            units between nodes and must never open them. */}
        <Card style={{ gap: 8, backgroundColor: t.colors.surface.lavender }}>
          <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
            <Ionicons name="cube" size={18} color={t.colors.accent.plum} />
            <Heading level={3} style={{ flex: 1 }}>Sealed unit · do not open</Heading>
          </View>
          <Body size="bodySm">Carry the bag sealed. Check the tamper-evident seal is intact and matches at handover — if it&apos;s broken or wrong, don&apos;t complete the leg and flag it in chat.</Body>
          <Pressable onPress={() => setSealOk((v) => !v)} style={{ flexDirection: "row", alignItems: "center", gap: 10, marginTop: 4 }}>
            <View style={{ width: 24, height: 24, borderRadius: 6, alignItems: "center", justifyContent: "center", backgroundColor: sealOk ? t.colors.success.pillText : t.colors.surface.page, borderWidth: 1.5, borderColor: sealOk ? t.colors.success.pillText : t.colors.text.secondary }}>
              {sealOk ? <Ionicons name="checkmark" size={16} color="#FFFFFF" /> : null}
            </View>
            <Body weight="700" color={t.colors.text.ink}>Seal intact &amp; matches</Body>
          </Pressable>
        </Card>

        <Card style={{ gap: 10 }}>
          <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
            <Ionicons name="location" size={18} color={t.colors.accent.plum} />
            <Body color={t.colors.text.ink} weight="700" style={{ flex: 1 }}>{leg.addressFormatted}</Body>
          </View>
          <Button label={`Navigate · ${mapsProvider === "waze" ? "Waze" : "Google Maps"}`} icon="navigate" variant="secondary" onPress={navigate} />
        </Card>

        {dest ? (
          <Card style={{ padding: 0, overflow: "hidden" }}>
            <View style={{ height: 200 }}>
              <MapView
                center={dest}
                markers={[
                  { id: "dest", lat: dest.lat, lng: dest.lng, kind: "dest", color: t.colors.accent.plum },
                  ...(leg.agentLocation ? [{ id: "me", lat: leg.agentLocation.geo.lat, lng: leg.agentLocation.geo.lng, kind: "agent" as const, color: t.colors.brand.primary }] : []),
                ]}
                tint={t.colors.brand.primary}
              />
            </View>
            <View style={{ padding: 14 }}>
              <Button label="Broadcast my location" icon="radio-outline" onPress={doBroadcast} />
            </View>
          </Card>
        ) : null}

        <View style={{ gap: 10 }}>
          {!leg.assignedToMe ? <Button label="Accept this leg" icon="checkmark-circle" onPress={doAccept} disabled={!driverId} /> : null}
          <Button label={leg.legType === "delivery" ? "Mark delivered" : "Mark collected"} icon="arrow-forward" onPress={doComplete} disabled={!driverId || !sealOk} />
          {!sealOk ? <Body size="bodySm" color={t.colors.text.secondary} style={{ textAlign: "center" }}>Confirm the seal is intact to complete this leg.</Body> : null}
        </View>

        <View style={{ gap: 10 }}>
          <Heading level={2}>Chat</Heading>
          <Card style={{ gap: 8 }}>
            {chat && chat.messages.length > 0 ? (
              chat.messages.map((m: any) => {
                const mine = m.senderUserId === driverId;
                return (
                  <View key={m._id} style={{ alignSelf: mine ? "flex-end" : "flex-start", maxWidth: "85%", backgroundColor: mine ? t.colors.brand.cta : t.colors.surface.muted, borderRadius: 16, paddingHorizontal: 12, paddingVertical: 8 }}>
                    <Body size="bodySm" color={mine ? "#FFFFFF" : t.colors.text.ink}>{m.body}</Body>
                  </View>
                );
              })
            ) : (
              <Body size="bodySm">No messages yet.</Body>
            )}
          </Card>
          <View style={{ flexDirection: "row", gap: 8, alignItems: "center" }}>
            <TextInput value={msg} onChangeText={setMsg} placeholder="Message the traveller…" placeholderTextColor={t.colors.text.secondary} style={{ flex: 1, height: 48, borderRadius: 999, paddingHorizontal: 16, backgroundColor: t.colors.surface.muted, color: t.colors.text.ink }} />
            <IconButton icon="send" onPress={sendMsg} bg={t.colors.brand.cta} color="#FFFFFF" />
          </View>
        </View>
      </ScrollView>

      {done ? (
        <View style={{ position: "absolute", top: 0, left: 0, right: 0, bottom: 0, backgroundColor: "rgba(22,22,26,0.6)", alignItems: "center", justifyContent: "center", padding: 24 }}>
          <Card style={{ width: "100%", maxWidth: 340, alignItems: "center", gap: 12, paddingVertical: 28 }}>
            <View style={{ width: 72, height: 72, borderRadius: 999, backgroundColor: t.colors.success.pillBg, alignItems: "center", justifyContent: "center" }}>
              <Ionicons name="checkmark" size={40} color={t.colors.success.pillText} />
            </View>
            <Heading level={2}>Leg complete</Heading>
            <Body style={{ textAlign: "center" }}>Nice work — your per-leg payout was added to earnings.</Body>
            <Button label="Back to legs" onPress={() => router.replace("/queue")} style={{ alignSelf: "stretch" }} />
          </Card>
        </View>
      ) : null}
    </View>
  );
}
