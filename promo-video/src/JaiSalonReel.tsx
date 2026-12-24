import React from "react";
import {
  AbsoluteFill,
  OffthreadVideo,
  Sequence,
  interpolate,
  spring,
  staticFile,
  useCurrentFrame,
  useVideoConfig,
} from "remotion";

const BG_DARK = "#141414";
const ACCENT = "#F96D24";

interface SceneConfig {
  id: string;
  start: number;
  duration: number;
  clip: string;
  mode: "mobile" | "desktop";
  playbackRate?: number;
  kicker: string;
  title: string;
  subtitle: string;
  zoomTarget?: { scale: number; xOffset?: number; yOffset?: number };
}

const SCENES: SceneConfig[] = [
  {
    id: "welcome",
    start: 80,
    duration: 210,
    clip: "clips/clip-1-welcome.mp4",
    mode: "mobile",
    playbackRate: 1.25,
    kicker: "01 • INSTANT ONBOARDING",
    title: "1-Tap Entry. 90-Day Login.",
    subtitle: "Returning guests skip forms automatically",
    zoomTarget: { scale: 1.04, yOffset: -10 },
  },
  {
    id: "home",
    start: 290,
    duration: 200,
    clip: "clips/clip-2-home.mp4",
    mode: "mobile",
    playbackRate: 1.3,
    kicker: "02 • LIVE AI CROWD",
    title: "Real-Time Chair Wait Status",
    subtitle: "Happy Hour promos & curated services",
    zoomTarget: { scale: 1.05, yOffset: 10 },
  },
  {
    id: "styles",
    start: 490,
    duration: 190,
    clip: "clips/clip-3-styles.mp4",
    mode: "mobile",
    playbackRate: 1.05,
    kicker: "03 • STYLE LOOKBOOK",
    title: "Show-to-Barber Design Guide",
    subtitle: "20+ hair & beard looks by face shape",
    zoomTarget: { scale: 1.06, yOffset: 0 },
  },
  {
    id: "book",
    start: 680,
    duration: 195,
    clip: "clips/clip-4-book.mp4",
    mode: "mobile",
    playbackRate: 1.2,
    kicker: "04 • SMART SCHEDULING",
    title: "7 AM – 9 PM IST Live Slots",
    subtitle: "Morning, Afternoon & Evening filters + No-Show guard",
    zoomTarget: { scale: 1.05, yOffset: -12 },
  },
  {
    id: "admin",
    start: 875,
    duration: 185,
    clip: "clips/clip-5-admin-overview.mp4",
    mode: "desktop",
    playbackRate: 1.3,
    kicker: "05 • OWNER DASHBOARD",
    title: "Unified Online + Offline Analytics",
    subtitle: "Track every walk-in bill, booking & monthly trend",
    zoomTarget: { scale: 1.08, yOffset: 24 },
  },
  {
    id: "pos",
    start: 1060,
    duration: 200,
    clip: "clips/clip-6-pos-invoice.mp4",
    mode: "desktop",
    playbackRate: 1.38,
    kicker: "06 • 2-TAP POS & INVOICE",
    title: "Fast Walk-In Bill & Digital Receipt",
    subtitle: "Haircut ₹60 • Cash/UPI • Branded PDF & WhatsApp bill",
    zoomTarget: { scale: 1.08, yOffset: -10 },
  },
];

const StudioBackdrop: React.FC = () => {
  const frame = useCurrentFrame();
  const pulse = Math.sin(frame / 28) * 18;

  return (
    <AbsoluteFill style={{ backgroundColor: BG_DARK }}>
      <div
        style={{
          position: "absolute",
          inset: 0,
          background: `radial-gradient(circle at 50% ${38 + pulse * 0.15}%, rgba(249,109,36,0.22) 0%, rgba(249,109,36,0.04) 42%, transparent 72%)`,
        }}
      />
      <div
        style={{
          position: "absolute",
          inset: 0,
          backgroundImage:
            "linear-gradient(rgba(255,255,255,0.03) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.03) 1px, transparent 1px)",
          backgroundSize: "56px 56px",
          maskImage:
            "radial-gradient(ellipse at center, black 40%, transparent 90%)",
        }}
      />
    </AbsoluteFill>
  );
};

const SceneCaption: React.FC<{
  kicker: string;
  title: string;
  subtitle: string;
  duration: number;
}> = ({ kicker, title, subtitle, duration }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const enter = spring({
    fps,
    frame,
    config: { damping: 14, stiffness: 130 },
  });
  const exitOpacity = interpolate(
    frame,
    [duration - 12, duration],
    [1, 0],
    { extrapolateLeft: "clamp", extrapolateRight: "clamp" }
  );

  const translateY = interpolate(enter, [0, 1], [32, 0]);

  return (
    <div
      style={{
        position: "absolute",
        top: 86,
        left: 64,
        right: 64,
        textAlign: "center",
        opacity: Math.min(enter, exitOpacity),
        transform: `translateY(${translateY}px)`,
        zIndex: 20,
      }}
    >
      <div
        style={{
          display: "inline-flex",
          alignItems: "center",
          gap: 10,
          padding: "10px 22px",
          borderRadius: 999,
          backgroundColor: "rgba(249,109,36,0.16)",
          border: `1.5px solid rgba(249,109,36,0.5)`,
          color: ACCENT,
          fontSize: 22,
          fontWeight: 800,
          letterSpacing: 2.2,
          fontFamily: "Inter, system-ui, sans-serif",
        }}
      >
        {kicker}
      </div>

      <h2
        style={{
          margin: "20px 0 10px",
          color: "#FFFFFF",
          fontSize: 54,
          lineHeight: 1.08,
          fontWeight: 900,
          letterSpacing: -1.2,
          fontFamily: "Inter, system-ui, sans-serif",
        }}
      >
        {title}
      </h2>

      <p
        style={{
          margin: 0,
          color: "rgba(255,255,255,0.72)",
          fontSize: 28,
          fontWeight: 500,
          lineHeight: 1.35,
          fontFamily: "Inter, system-ui, sans-serif",
        }}
      >
        {subtitle}
      </p>
    </div>
  );
};

const PhoneFrameScene: React.FC<{ scene: SceneConfig }> = ({ scene }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const enter = spring({
    fps,
    frame,
    config: { damping: 16, stiffness: 110 },
  });
  const fadeOut = interpolate(
    frame,
    [scene.duration - 14, scene.duration],
    [1, 0],
    { extrapolateLeft: "clamp", extrapolateRight: "clamp" }
  );

  const progress = Math.min(1, frame / scene.duration);
  const scale = interpolate(
    progress,
    [0, 1],
    [0.98, scene.zoomTarget?.scale ?? 1.04]
  );
  const rise = interpolate(enter, [0, 1], [80, 0]);

  return (
    <AbsoluteFill>
      <SceneCaption
        kicker={scene.kicker}
        title={scene.title}
        subtitle={scene.subtitle}
        duration={scene.duration}
      />

      <div
        style={{
          position: "absolute",
          top: 390,
          left: 0,
          right: 0,
          display: "flex",
          justifyContent: "center",
          opacity: Math.min(enter, fadeOut),
          transform: `translateY(${rise}px) scale(${scale})`,
        }}
      >
        {/* Sleek Titanium Smartphone Frame */}
        <div
          style={{
            width: 660,
            height: 1410,
            borderRadius: 68,
            padding: 18,
            background:
              "linear-gradient(145deg, #3A3A3C 0%, #1C1C1E 45%, #2C2C2E 100%)",
            boxShadow:
              "0 40px 100px rgba(0,0,0,0.75), 0 0 0 2px rgba(255,255,255,0.12), 0 0 90px rgba(249,109,36,0.22)",
            position: "relative",
          }}
        >
          {/* Dynamic Island Pill */}
          <div
            style={{
              position: "absolute",
              top: 30,
              left: "50%",
              transform: "translateX(-50%)",
              width: 150,
              height: 36,
              borderRadius: 999,
              backgroundColor: "#000000",
              zIndex: 15,
              boxShadow: "0 2px 8px rgba(0,0,0,0.5)",
            }}
          />

          <div
            style={{
              width: "100%",
              height: "100%",
              borderRadius: 52,
              overflow: "hidden",
              backgroundColor: "#000000",
              position: "relative",
            }}
          >
            <OffthreadVideo
              src={staticFile(scene.clip)}
              playbackRate={scene.playbackRate ?? 1}
              style={{
                width: "100%",
                height: "100%",
                objectFit: "cover",
              }}
            />
          </div>
        </div>
      </div>
    </AbsoluteFill>
  );
};

const LaptopFrameScene: React.FC<{ scene: SceneConfig }> = ({ scene }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const enter = spring({
    fps,
    frame,
    config: { damping: 16, stiffness: 105 },
  });
  const fadeOut = interpolate(
    frame,
    [scene.duration - 14, scene.duration],
    [1, 0],
    { extrapolateLeft: "clamp", extrapolateRight: "clamp" }
  );

  const progress = Math.min(1, frame / scene.duration);
  const zoom = interpolate(
    progress,
    [0, 1],
    [1, scene.zoomTarget?.scale ?? 1.07]
  );
  const rise = interpolate(enter, [0, 1], [70, 0]);

  return (
    <AbsoluteFill>
      <SceneCaption
        kicker={scene.kicker}
        title={scene.title}
        subtitle={scene.subtitle}
        duration={scene.duration}
      />

      <div
        style={{
          position: "absolute",
          top: 470,
          left: 0,
          right: 0,
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          opacity: Math.min(enter, fadeOut),
          transform: `translateY(${rise}px) scale(${zoom})`,
        }}
      >
        {/* MacBook Screen Lid */}
        <div
          style={{
            width: 960,
            height: 615,
            borderRadius: "28px 28px 10px 10px",
            padding: 16,
            background: "linear-gradient(160deg, #2D2D30 0%, #111113 100%)",
            border: "2px solid rgba(255,255,255,0.16)",
            boxShadow:
              "0 40px 110px rgba(0,0,0,0.8), 0 0 90px rgba(249,109,36,0.22)",
            position: "relative",
          }}
        >
          {/* Webcam dot */}
          <div
            style={{
              position: "absolute",
              top: 6,
              left: "50%",
              transform: "translateX(-50%)",
              width: 8,
              height: 8,
              borderRadius: 999,
              backgroundColor: "#3A3A3D",
            }}
          />
          <div
            style={{
              width: "100%",
              height: "100%",
              borderRadius: 14,
              overflow: "hidden",
              backgroundColor: "#F6F6F6",
            }}
          >
            <OffthreadVideo
              src={staticFile(scene.clip)}
              playbackRate={scene.playbackRate ?? 1}
              style={{
                width: "100%",
                height: "100%",
                objectFit: "cover",
              }}
            />
          </div>
        </div>

        {/* Aluminum Laptop Base */}
        <div
          style={{
            width: 1030,
            height: 28,
            borderRadius: "4px 4px 20px 20px",
            background:
              "linear-gradient(180deg, #525258 0%, #2C2C30 65%, #1A1A1D 100%)",
            boxShadow: "0 20px 50px rgba(0,0,0,0.65)",
            display: "flex",
            justifyContent: "center",
          }}
        >
          <div
            style={{
              width: 150,
              height: 8,
              borderRadius: "0 0 8px 8px",
              backgroundColor: "#1F1F22",
            }}
          />
        </div>

        {/* Feature Callout Badges below laptop */}
        <div
          style={{
            marginTop: 58,
            display: "flex",
            flexWrap: "wrap",
            justifyContent: "center",
            gap: 16,
            padding: "0 48px",
          }}
        >
          {[
            "Live Revenue Split",
            "1-Tap Walk-In POS",
            "Instant WhatsApp Bills",
            "Zero Double-Booking",
          ].map((tag) => (
            <div
              key={tag}
              style={{
                padding: "14px 26px",
                borderRadius: 999,
                backgroundColor: "rgba(255,255,255,0.07)",
                border: "1px solid rgba(255,255,255,0.14)",
                color: "#FFFFFF",
                fontSize: 24,
                fontWeight: 700,
                fontFamily: "Inter, system-ui, sans-serif",
              }}
            >
              <span style={{ color: ACCENT, marginRight: 8 }}>●</span>
              {tag}
            </div>
          ))}
        </div>
      </div>
    </AbsoluteFill>
  );
};

const IntroCard: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const pop = spring({
    fps,
    frame,
    config: { damping: 12, stiffness: 110 },
  });
  const fadeOut = interpolate(frame, [74, 90], [1, 0], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });

  return (
    <AbsoluteFill
      style={{
        justifyContent: "center",
        alignItems: "center",
        padding: 80,
        opacity: fadeOut,
        transform: `scale(${interpolate(pop, [0, 1], [0.88, 1])})`,
      }}
    >
      <div
        style={{
          width: 148,
          height: 148,
          borderRadius: 42,
          backgroundColor: ACCENT,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          boxShadow: "0 24px 70px rgba(249,109,36,0.48)",
          marginBottom: 42,
        }}
      >
        <svg
          width="74"
          height="74"
          viewBox="0 0 24 24"
          fill="none"
          stroke="#FFFFFF"
          strokeWidth="2.3"
          strokeLinecap="round"
          strokeLinejoin="round"
          style={{ transform: "rotate(-45deg)" }}
        >
          <circle cx="6" cy="6" r="3" />
          <path d="M8.12 8.12 12 12" />
          <path d="M20 4 8.12 15.88" />
          <circle cx="6" cy="18" r="3" />
          <path d="M14.8 14.8 20 20" />
        </svg>
      </div>

      <p
        style={{
          color: ACCENT,
          fontSize: 26,
          fontWeight: 800,
          letterSpacing: 4,
          margin: 0,
          fontFamily: "Inter, system-ui, sans-serif",
        }}
      >
        INTRODUCING
      </p>

      <h1
        style={{
          color: "#FFFFFF",
          fontSize: 78,
          fontWeight: 900,
          textAlign: "center",
          lineHeight: 1.05,
          margin: "18px 0 22px",
          letterSpacing: -1.8,
          fontFamily: "Inter, system-ui, sans-serif",
        }}
      >
        Jai Unisex Salon
      </h1>

      <p
        style={{
          color: "rgba(255,255,255,0.75)",
          fontSize: 34,
          fontWeight: 500,
          textAlign: "center",
          lineHeight: 1.4,
          margin: 0,
          maxWidth: 820,
          fontFamily: "Inter, system-ui, sans-serif",
        }}
      >
        AI Crowd Telemetry • 7 AM–9 PM Booking • 2-Tap POS
      </p>
    </AbsoluteFill>
  );
};

const OutroCard: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const pop = spring({
    fps,
    frame,
    config: { damping: 14, stiffness: 120 },
  });

  return (
    <AbsoluteFill
      style={{
        justifyContent: "center",
        alignItems: "center",
        padding: 80,
        opacity: pop,
        transform: `scale(${interpolate(pop, [0, 1], [0.92, 1])})`,
      }}
    >
      <div
        style={{
          padding: "14px 30px",
          borderRadius: 999,
          backgroundColor: "rgba(249,109,36,0.18)",
          border: `1.5px solid ${ACCENT}`,
          color: ACCENT,
          fontSize: 24,
          fontWeight: 800,
          letterSpacing: 2.5,
          marginBottom: 32,
          fontFamily: "Inter, system-ui, sans-serif",
        }}
      >
        OPEN DAILY • 7:00 AM – 9:00 PM IST
      </div>

      <h1
        style={{
          color: "#FFFFFF",
          fontSize: 70,
          fontWeight: 900,
          textAlign: "center",
          lineHeight: 1.1,
          margin: "0 0 24px",
          letterSpacing: -1.5,
          fontFamily: "Inter, system-ui, sans-serif",
        }}
      >
        Jai Unisex Salon —
        <br />
        <span style={{ color: ACCENT }}>Smart Salon Experience</span>
      </h1>

      <p
        style={{
          color: "rgba(255,255,255,0.72)",
          fontSize: 32,
          fontWeight: 500,
          textAlign: "center",
          margin: "0 0 46px",
          fontFamily: "Inter, system-ui, sans-serif",
        }}
      >
        Skip the waiting room. Book &amp; style in seconds.
      </p>

      <div
        style={{
          padding: "22px 52px",
          borderRadius: 999,
          backgroundColor: ACCENT,
          color: "#FFFFFF",
          fontSize: 32,
          fontWeight: 800,
          boxShadow: "0 20px 60px rgba(249,109,36,0.45)",
          fontFamily: "Inter, system-ui, sans-serif",
        }}
      >
        Book Your Chair Now →
      </div>
    </AbsoluteFill>
  );
};

export const JaiSalonReel: React.FC = () => {
  const frame = useCurrentFrame();
  const progressPct = Math.min(100, (frame / 1350) * 100);

  return (
    <AbsoluteFill>
      <StudioBackdrop />

      <Sequence from={0} durationInFrames={80}>
        <IntroCard />
      </Sequence>

      {SCENES.map((scene) => (
        <Sequence
          key={scene.id}
          from={scene.start}
          durationInFrames={scene.duration}
        >
          {scene.mode === "mobile" ? (
            <PhoneFrameScene scene={scene} />
          ) : (
            <LaptopFrameScene scene={scene} />
          )}
        </Sequence>
      ))}

      <Sequence from={1260} durationInFrames={90}>
        <OutroCard />
      </Sequence>

      {/* Bottom studio progress bar & brand watermark */}
      <div
        style={{
          position: "absolute",
          bottom: 36,
          left: 64,
          right: 64,
          display: "flex",
          flexDirection: "column",
          gap: 12,
          zIndex: 30,
        }}
      >
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            color: "rgba(255,255,255,0.5)",
            fontSize: 20,
            fontWeight: 700,
            fontFamily: "Inter, system-ui, sans-serif",
          }}
        >
          <span>JAI UNISEX SALON</span>
          <span>SMART SALON OS</span>
        </div>
        <div
          style={{
            height: 6,
            borderRadius: 999,
            backgroundColor: "rgba(255,255,255,0.12)",
            overflow: "hidden",
          }}
        >
          <div
            style={{
              height: "100%",
              width: `${progressPct}%`,
              backgroundColor: ACCENT,
            }}
          />
        </div>
      </div>
    </AbsoluteFill>
  );
};
