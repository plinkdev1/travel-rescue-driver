import React, { useState } from "react";
import { Linking, Pressable, ScrollView, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useLocalSearchParams, useRouter } from "expo-router";
import { useMutation, useQuery } from "convex/react";
import type { FunctionReturnType } from "convex/server";
import { api, type Id } from "../../../lib/api";
import { errorMessage } from "../../../lib/errors";
import { useT } from "../../../lib/i18n";
import { currentPosition } from "../../../lib/location";
import { useTheme } from "../../../lib/theme";
import { Chat } from "../../../components/Chat";
import { useWorker } from "../../../components/Gate";
import { Notice } from "../../../components/forms";
import { PageHeader } from "../../../components/PageHeader";
import { Body, Button, Card, Heading, Pill } from "../../../components/ui";
import MapView from "../../../components/Map/MapView";
import { formatMoney, LEG_LABEL, STATUS_LABEL } from "../../../lib/format";
import { useAppStore } from "../../../store/appStore";

type LegView = FunctionReturnType<typeof api.driver.getLeg>;

/**
 * One leg: a delivery to a traveller, or the collection of a return. An open
 * leg shows only the area it goes to; the name and street appear once the
 * driver has accepted it. Only the driver who took a leg can finish it — and so
 * be paid for it — once.
 */
export default function Leg() {
  const t = useTheme();
  const { t: tr } = useT();
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id: string }>();
  const reservationId = id as Id<"reservations">;
  const me = useWorker();
  // Finishing a leg moves the booking on, and the booking may then no longer be
  // this driver's to see. So while a leg is being finished the screen works from
  // the copy it already has and stops listening for changes.
  const [finishing, setFinishing] = useState<LegView | null>(null);
  const live = useQuery(api.driver.getLeg, finishing ? "skip" : { reservationId });
  const leg = finishing ?? live;
  const accept = useMutation(api.driver.acceptLeg);
  const complete = useMutation(api.driver.completeLeg);
  const broadcast = useMutation(api.partner.broadcastLocation);
  const mapsProvider = useAppStore((s) => s.mapsProvider);

  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [paid, setPaid] = useState<{ amountMinor: number; currency: string } | null>(null);
  const [sealOk, setSealOk] = useState(false);

  if (leg === undefined) return <View style={{ flex: 1, backgroundColor: t.colors.surface.lavender }} />;
  const dest = leg.destination;
  const breakdown = leg.earningsBreakdown;

  /** Run one action, with one tap at a time and a visible reason when it is refused. */
  const run = async (key: string, action: () => Promise<unknown>, done?: string) => {
    if (busy !== null) return;
    setBusy(key);
    setError(null);
    setNotice(null);
    try {
      await action();
      if (done) setNotice(done);
    } catch (cause) {
      setError(errorMessage(tr, cause));
    } finally {
      setBusy(null);
    }
  };

  const navigate = () => {
    if (!dest) return;
    const url = mapsProvider === "waze" ? `https://waze.com/ul?ll=${dest.lat},${dest.lng}&navigate=yes` : `https://www.google.com/maps/dir/?api=1&destination=${dest.lat},${dest.lng}`;
    Linking.openURL(url);
  };
  const doAccept = () => run("accept", () => accept({ reservationId }));
  const doComplete = () =>
    run("complete", async () => {
      setFinishing(leg);
      try {
        const result = await complete({ reservationId });
        setPaid({ amountMinor: result.earningsMinor, currency: leg.currency });
      } catch (cause) {
        setFinishing(null); // refused: show the leg as it really is again
        throw cause;
      }
    });
  const doBroadcast = () =>
    run(
      "broadcast",
      async () => {
        // The shared demo account has no courier on the road: stand in a point near the destination.
        const geo = me.isDemo && dest ? { lat: dest.lat + 0.003, lng: dest.lng + 0.002 } : await currentPosition();
        await broadcast({ reservationId, geo });
      },
      "Location shared with the traveller.",
    );

  const lines: { label: string; amountMinor: number }[] = [
    { label: "Base", amountMinor: breakdown.baseMinor },
    { label: `Distance · ${breakdown.distanceKm} km`, amountMinor: breakdown.distanceMinor },
    { label: "Busy-time bonus", amountMinor: breakdown.surgeMinor },
    { label: "Minimum top-up", amountMinor: breakdown.minTopUpMinor },
  ].filter((line) => line.amountMinor > 0);

  return (
    <View style={{ flex: 1, backgroundColor: t.colors.surface.page }}>
      <PageHeader title={LEG_LABEL[leg.legType]} fallback="/queue" />

      <ScrollView contentContainerStyle={{ padding: 20, paddingBottom: 40, gap: 16 }} showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">
        <View style={{ gap: 8 }}>
          <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center" }}>
            <Pill label={STATUS_LABEL[leg.status] ?? leg.status} bg={t.colors.surface.lavender} color={t.colors.brand.primary} />
            <Heading level={3}>{formatMoney(leg.earningsMinor, leg.currency)}</Heading>
          </View>
          <Heading level={1}>{leg.tierName}</Heading>
          {leg.customerName ? <Body size="bodyLg">{leg.customerName}</Body> : null}
        </View>

        {leg.offer ? <Notice tone="info">{tr("wk_offerNote")}</Notice> : null}

        {/* Why the leg pays what it pays. */}
        <Card style={{ gap: 6 }}>
          <Heading level={3}>What this leg pays</Heading>
          {lines.map((line) => (
            <View key={line.label} style={{ flexDirection: "row", justifyContent: "space-between" }}>
              <Body size="bodySm">{line.label}</Body>
              <Body size="bodySm" color={t.colors.text.ink} weight="700">{formatMoney(line.amountMinor, leg.currency)}</Body>
            </View>
          ))}
          {leg.tipMinor > 0 ? (
            <View style={{ flexDirection: "row", justifyContent: "space-between" }}>
              <Body size="bodySm">Tip from the traveller</Body>
              <Body size="bodySm" color={t.colors.success.text} weight="700">+ {formatMoney(leg.tipMinor, leg.currency)}</Body>
            </View>
          ) : null}
        </Card>

        {/* Couriers move sealed units and never open them. */}
        <Card style={{ gap: 8, backgroundColor: t.colors.surface.lavender }}>
          <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
            <Ionicons name="cube" size={18} color={t.colors.accent.plum} />
            <Heading level={3} style={{ flex: 1 }}>Sealed unit · do not open</Heading>
          </View>
          <Body size="bodySm">Carry the bag sealed. Check the tamper seal is intact at handover — if it&apos;s broken, don&apos;t complete the leg and say so in the chat.</Body>
          {leg.assignedToMe ? (
            <Pressable onPress={() => setSealOk((v) => !v)} accessibilityRole="checkbox" accessibilityLabel="Seal intact" aria-checked={sealOk} style={{ flexDirection: "row", alignItems: "center", gap: 10, marginTop: 4 }}>
              <View style={{ width: 24, height: 24, borderRadius: 6, alignItems: "center", justifyContent: "center", backgroundColor: sealOk ? t.colors.success.pillText : t.colors.surface.page, borderWidth: 1.5, borderColor: sealOk ? t.colors.success.pillText : t.colors.text.secondary }}>
                {sealOk ? <Ionicons name="checkmark" size={16} color="#FFFFFF" /> : null}
              </View>
              <Body weight="700" color={t.colors.text.ink}>Seal intact</Body>
            </Pressable>
          ) : null}
        </Card>

        <Card style={{ gap: 10 }}>
          <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
            <Ionicons name="location" size={18} color={t.colors.accent.plum} />
            <Body color={t.colors.text.ink} weight="700" style={{ flex: 1 }}>{leg.addressFormatted ?? ""}</Body>
            {leg.offer ? <Pill label={tr("wk_areaOnly")} bg={t.colors.surface.muted} /> : null}
          </View>
          {/* An open leg shows only its area: there is nowhere exact to navigate to yet. */}
          {dest && !leg.offer ? <Button label={`Navigate · ${mapsProvider === "waze" ? "Waze" : "Google Maps"}`} icon="navigate" variant="secondary" onPress={navigate} /> : null}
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
            {leg.assignedToMe ? (
              <View style={{ padding: 14 }}>
                <Button label="Share my location" icon="radio-outline" onPress={doBroadcast} loading={busy === "broadcast"} disabled={busy !== null && busy !== "broadcast"} />
              </View>
            ) : null}
          </Card>
        ) : null}

        {error ? <Notice tone="error">{error}</Notice> : null}
        {notice ? <Notice tone="success">{notice}</Notice> : null}

        <View style={{ gap: 10 }}>
          {leg.assignedToMe ? (
            <>
              <Button
                label={leg.legType === "delivery" ? "Mark delivered" : "Mark collected"}
                icon="arrow-forward"
                onPress={doComplete}
                loading={busy === "complete"}
                disabled={!sealOk || (busy !== null && busy !== "complete")}
              />
              {!sealOk ? <Body size="bodySm" style={{ textAlign: "center" }}>Confirm the seal is intact to complete this leg.</Body> : null}
            </>
          ) : (
            <Button label="Accept this leg" icon="checkmark-circle" onPress={doAccept} loading={busy === "accept"} disabled={busy !== null && busy !== "accept"} />
          )}
        </View>

        {leg.offer ? null : <Chat reservationId={reservationId} />}
      </ScrollView>

      {paid ? (
        <View style={{ position: "absolute", top: 0, left: 0, right: 0, bottom: 0, backgroundColor: "rgba(22,22,26,0.6)", alignItems: "center", justifyContent: "center", padding: 24 }}>
          <Card style={{ width: "100%", maxWidth: 340, alignItems: "center", gap: 12, paddingVertical: 28 }}>
            <View style={{ width: 72, height: 72, borderRadius: 999, backgroundColor: t.colors.success.pillBg, alignItems: "center", justifyContent: "center" }}>
              <Ionicons name="checkmark" size={40} color={t.colors.success.pillText} />
            </View>
            <Heading level={2}>Leg complete</Heading>
            <Body style={{ textAlign: "center" }}>{formatMoney(paid.amountMinor, paid.currency)} was added to your earnings.</Body>
            <Button label="Back to legs" onPress={() => router.replace("/queue")} style={{ alignSelf: "stretch" }} />
          </Card>
        </View>
      ) : null}
    </View>
  );
}
