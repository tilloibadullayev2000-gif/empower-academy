<!DOCTYPE html>
<html lang="uz">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Empower Academy — New Year Admin Dashboard</title>
  <script src="https://cdn.jsdelivr.net/npm/chart.js"></script>
  <link rel="preconnect" href="https://fonts.googleapis.com" />
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
  <link href="https://fonts.googleapis.com/css2?family=Caveat:wght@700&family=Great+Vibes&family=Plus+Jakarta+Sans:wght@500;600;700;800;900&display=swap" rel="stylesheet" />
  <style>
    :root {
      --bg: #eef4ff;
      --card: rgba(255, 255, 255, 0.92);
      --text: #1e293b;
      --heading: #0f172a;
      --muted: #64748b;
      --border: rgba(255, 215, 0, 0.55);
      --input-bg: rgba(255, 255, 255, 0.94);
      --row-border: #f1f5f9;
    }
    body.dark {
      --bg: #0b1120;
      --card: rgba(17, 25, 46, 0.92);
      --text: #e2e8f0;
      --heading: #f8fafc;
      --muted: #94a3b8;
      --border: rgba(255, 215, 0, 0.35);
      --input-bg: rgba(22, 32, 51, 0.95);
      --row-border: #1e293b;
    }
    *, *::before, *::after { box-sizing: border-box; margin: 0; padding: 0; font-family: 'Plus Jakarta Sans', 'Segoe UI', sans-serif; }

    body {
      background: var(--bg);
      color: var(--text);
      min-height: 100vh;
      position: relative;
      overflow-x: hidden;
      transition: background 0.25s ease, color 0.25s ease;
    }

    .ny-wallpaper-layer {
      position: fixed;
      inset: 0;
      z-index: 0;
      pointer-events: none;
      overflow: hidden;
    }
    .ny-wallpaper-slide {
      position: absolute;
      inset: 0;
      background-size: cover;
      background-position: center;
      background-repeat: no-repeat;
      opacity: 1;
      filter: saturate(1.08) contrast(1.02) brightness(0.95);
    }
    body.dark .ny-wallpaper-slide {
      filter: saturate(1.05) contrast(1.03) brightness(0.58);
    }

    .ny-wallpaper-veil {
      position: fixed;
      inset: 0;
      z-index: 1;
      pointer-events: none;
      background: linear-gradient(
        180deg,
        rgba(8, 16, 36, 0.34) 0%,
        rgba(15, 23, 42, 0.16) 45%,
        rgba(8, 16, 36, 0.36) 100%
      );
    }
    body.dark .ny-wallpaper-veil {
      background: linear-gradient(
        180deg,
        rgba(5, 10, 24, 0.56) 0%,
        rgba(9, 15, 34, 0.42) 50%,
        rgba(5, 10, 24, 0.62) 100%
      );
    }

    #fireworksCanvas {
      position: fixed;
      inset: 0;
      width: 100%;
      height: 100%;
      pointer-events: none;
      z-index: 2;
    }

    #snowCanvas {
      position: fixed;
      inset: 0;
      width: 100%;
      height: 100%;
      pointer-events: none;
      z-index: 3;
    }

    .topbar {
      background: rgba(10, 18, 38, 0.88);
      backdrop-filter: blur(12px);
      padding: 10px 24px;
      display: flex;
      justify-content: space-between;
      align-items: center;
      border-bottom: 1.5px solid rgba(255, 215, 0, 0.5);
      position: sticky;
      top: 0;
      z-index: 30;
      gap: 12px;
      flex-wrap: wrap;
    }

    .brand-cluster {
      display: flex;
      align-items: center;
      gap: 14px;
      flex-wrap: wrap;
    }
    .brand {
      display: flex;
      align-items: center;
      gap: 11px;
      position: relative;
    }

    .logo-cap-wrap {
      position: relative;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      padding-top: 5px;
    }
    .brand-logo-img {
      width: 42px;
      height: 42px;
      border-radius: 11px;
      object-fit: cover;
      border: 1.5px solid rgba(255, 215, 0, 0.65);
      background: #fff;
      position: relative;
      z-index: 1;
    }
    .logo-santa-cap {
      position: absolute;
      top: -11px;
      left: -10px;
      width: 32px;
      height: 28px;
      transform: rotate(-18deg);
      z-index: 3;
      pointer-events: none;
      filter: drop-shadow(0 3px 6px rgba(0, 0, 0, 0.35));
      animation: capTilt 3.4s ease-in-out infinite;
    }
    @keyframes capTilt {
      0%, 100% { transform: rotate(-18deg) translateY(0); }
      50% { transform: rotate(-12deg) translateY(-1.5px); }
    }

    .brand-title-wrap {
      position: relative;
      display: inline-flex;
      flex-direction: column;
      line-height: 1.05;
      padding: 3px 8px;
      border-radius: 10px;
      background: radial-gradient(circle at 50% 50%, rgba(250, 204, 21, 0.16), transparent 75%);
    }
    .brand-title {
      font-size: 21px;
      font-weight: 900;
      letter-spacing: 1px;
      background: linear-gradient(90deg, #fde047, #fb7185, #38bdf8, #4ade80, #fde047);
      background-size: 240% auto;
      -webkit-background-clip: text;
      background-clip: text;
      color: transparent;
      animation: epicTitleShift 3.2s linear infinite, epicTitleGlow 2.2s ease-in-out infinite alternate;
    }
    .brand-sub {
      font-size: 9.5px;
      font-weight: 900;
      letter-spacing: 2.8px;
      margin-top: 2px;
      color: #fde047;
      text-shadow: 0 0 8px rgba(250, 204, 21, 0.85), 0 0 18px rgba(225, 29, 72, 0.7);
      animation: subPulse 2s ease-in-out infinite alternate;
    }
    @keyframes epicTitleShift {
      0% { background-position: 0% 50%; }
      100% { background-position: 240% 50%; }
    }
    @keyframes epicTitleGlow {
      0% { filter: drop-shadow(0 0 6px rgba(250, 204, 21, 0.65)) drop-shadow(0 0 14px rgba(244, 63, 94, 0.45)); }
      100% { filter: drop-shadow(0 0 12px rgba(56, 189, 248, 0.85)) drop-shadow(0 0 22px rgba(250, 204, 21, 0.9)); }
    }
    @keyframes subPulse {
      0% { opacity: 0.8; letter-spacing: 2.5px; }
      100% { opacity: 1; letter-spacing: 3.1px; }
    }

    .admin-badge {
      background: linear-gradient(135deg, #dc2626, #16a34a);
      color: #fff;
      font-size: 10.5px;
      font-weight: 800;
      padding: 5px 11px;
      border-radius: 99px;
      letter-spacing: 0.4px;
      box-shadow: 0 4px 12px rgba(220, 38, 38, 0.35);
      white-space: nowrap;
    }

    .top-santa-greeting {
      display: inline-flex;
      align-items: center;
      gap: 6px;
      padding: 2px 6px;
      pointer-events: none;
      user-select: none;
    }
    .top-santa-emoji {
      font-size: 23px;
      line-height: 1;
      filter: drop-shadow(0 4px 10px rgba(0, 0, 0, 0.35));
    }
    .top-ny-script {
      font-family: 'Great Vibes', cursive;
      font-size: 27px;
      line-height: 1;
      color: #fde047;
      text-shadow: 0 2px 10px rgba(0, 0, 0, 0.55), 0 0 16px rgba(250, 204, 21, 0.4);
      transform: rotate(-4deg);
      display: inline-block;
      white-space: nowrap;
    }

    .top-festive-decor {
      flex: 1 1 210px;
      min-width: 190px;
      max-width: 440px;
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      pointer-events: none;
      user-select: none;
      gap: 2px;
    }
    .top-lights-row {
      width: 100%;
      display: flex;
      align-items: flex-start;
      justify-content: space-around;
      position: relative;
      padding: 0 4px;
    }
    .top-lights-row::before {
      content: "";
      position: absolute;
      top: 2px;
      left: 4%;
      right: 4%;
      height: 1.5px;
      background: rgba(253, 224, 71, 0.45);
      border-radius: 99px;
    }
    .festive-bulb {
      position: relative;
      display: inline-flex;
      flex-direction: column;
      align-items: center;
      padding-top: 2px;
    }
    .bulb-cap {
      width: 5px;
      height: 4px;
      background: #475569;
      border-radius: 2px 2px 0 0;
    }
    .bulb-glass {
      width: 9px;
      height: 12px;
      border-radius: 50% 50% 45% 45%;
      animation: bulbTwinkle var(--twinkle-dur, 1.1s) ease-in-out var(--twinkle-delay, 0s) infinite alternate;
    }
    .bulb-red { background: #ff3b5c; color: #ff3b5c; }
    .bulb-gold { background: #fde047; color: #fde047; }
    .bulb-green { background: #22c55e; color: #22c55e; }
    .bulb-cyan { background: #38bdf8; color: #38bdf8; }
    .bulb-pink { background: #f472b6; color: #f472b6; }

    @keyframes bulbTwinkle {
      0% {
        opacity: 0.25;
        transform: scale(0.84) translateY(0px);
        box-shadow: 0 0 2px currentColor;
      }
      100% {
        opacity: 1;
        transform: scale(1.16) translateY(1.5px);
        box-shadow: 0 0 10px currentColor, 0 0 18px currentColor;
      }
    }

    .top-trees-row {
      width: 100%;
      display: flex;
      align-items: center;
      justify-content: space-between;
      padding: 0 6px;
      font-size: 15px;
      line-height: 1;
    }
    .mini-tree-blink {
      display: inline-block;
      animation: treeShimmer 1.6s ease-in-out var(--tree-delay, 0s) infinite alternate;
    }
    @keyframes treeShimmer {
      0% {
        transform: scale(0.92);
        filter: drop-shadow(0 0 2px rgba(34, 197, 94, 0.35));
      }
      100% {
        transform: scale(1.12);
        filter: drop-shadow(0 0 9px rgba(253, 224, 71, 0.9)) drop-shadow(0 0 14px rgba(34, 197, 94, 0.85));
      }
    }

    .top-actions { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; }

    .auto-refresh-btn {
      background: linear-gradient(135deg, #0284c7, #2563eb);
      color: #fff;
      border: 1px solid rgba(255, 215, 0, 0.55);
      padding: 7px 11px;
      border-radius: 10px;
      font-size: 12px;
      font-weight: 800;
      cursor: pointer;
      box-shadow: 0 4px 12px rgba(37, 99, 235, 0.32);
      white-space: nowrap;
      transition: transform 0.15s ease, box-shadow 0.2s ease;
    }
    .auto-refresh-btn:hover {
      transform: translateY(-1px);
      box-shadow: 0 6px 16px rgba(37, 99, 235, 0.45);
    }

    .logout-btn {
      background: #ffffff;
      color: #dc2626;
      border: none;
      padding: 7px 13px;
      border-radius: 10px;
      font-weight: 800;
      font-size: 12px;
      cursor: pointer;
    }
    .profile-logo-btn {
      width: 36px;
      height: 36px;
      border-radius: 50%;
      padding: 0;
      background: #ffffff;
      border: 2px solid rgba(255, 215, 0, 0.8);
      display: inline-flex;
      align-items: center;
      justify-content: center;
      cursor: pointer;
      overflow: hidden;
      box-shadow: 0 4px 12px rgba(0, 0, 0, 0.28);
      transition: transform 0.15s ease, box-shadow 0.2s ease;
    }
    .profile-logo-btn:hover {
      transform: scale(1.06);
      box-shadow: 0 0 14px rgba(255, 215, 0, 0.65);
    }
    .profile-logo-btn img {
      width: 100%;
      height: 100%;
      object-fit: cover;
      display: block;
    }

    .app-shell {
      display: flex;
      min-height: calc(100vh - 64px);
      position: relative;
      z-index: 10;
    }

    .sidebar {
      width: 98px;
      flex-shrink: 0;
      padding: 16px 10px;
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: 10px;
      background: rgba(15, 23, 42, 0.56);
      backdrop-filter: blur(10px);
      border-right: 1px solid rgba(255, 255, 255, 0.12);
    }
    .side-nav-item {
      width: 78px;
      padding: 10px 6px;
      border-radius: 16px;
      border: 1px solid transparent;
      background: transparent;
      color: rgba(255, 255, 255, 0.88);
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: 5px;
      cursor: pointer;
      font-size: 11px;
      font-weight: 700;
      text-decoration: none;
      text-align: center;
      transition: all 0.2s ease;
    }
    .side-nav-item:hover {
      background: rgba(255, 255, 255, 0.14);
      color: #fff;
    }
    .side-nav-item.active {
      background: linear-gradient(135deg, #2563eb, #3b82f6);
      color: #ffffff;
      box-shadow: 0 8px 20px rgba(37, 99, 235, 0.45);
      border-color: rgba(255, 215, 0, 0.55);
    }
    .side-nav-item.tg-help-link {
      background: rgba(16, 185, 129, 0.18);
      border-color: rgba(52, 211, 153, 0.35);
      color: #a7f3d0;
    }
    .side-nav-item.tg-help-link:hover {
      background: linear-gradient(135deg, #059669, #10b981);
      color: #ffffff;
    }
    .side-ico {
      font-size: 18px;
      line-height: 1;
    }

    .container {
      flex: 1;
      min-width: 0;
      max-width: 1340px;
      margin: 0 auto;
      padding: 16px 24px 36px;
    }

    .ny-banner {
      background: linear-gradient(90deg, rgba(15, 23, 42, 0.84) 0%, rgba(30, 41, 59, 0.78) 55%, rgba(15, 23, 42, 0.84) 100%);
      backdrop-filter: blur(10px);
      border: 1px solid rgba(255, 215, 0, 0.35);
      border-radius: 16px;
      padding: 10px 16px;
      margin-bottom: 16px;
      display: flex;
      justify-content: space-between;
      align-items: center;
      gap: 12px;
      flex-wrap: wrap;
      color: #f8fafc;
      box-shadow: 0 8px 24px rgba(0, 0, 0, 0.18);
    }
    .ny-banner-text {
      display: flex;
      align-items: center;
      gap: 8px;
      font-size: 12.5px;
      font-weight: 700;
    }
    .ny-banner-right {
      display: flex;
      align-items: center;
      gap: 8px;
      flex-wrap: wrap;
    }
    .ny-banner-pill {
      background: rgba(245, 158, 11, 0.22);
      color: #fde047;
      border: 1px solid rgba(250, 204, 21, 0.4);
      padding: 4px 12px;
      border-radius: 99px;
      font-size: 11.5px;
      font-weight: 800;
    }
    .refresh-status-pill {
      background: rgba(56, 189, 248, 0.18);
      color: #7dd3fc;
      border: 1px solid rgba(56, 189, 248, 0.45);
      padding: 4px 12px;
      border-radius: 99px;
      font-size: 11.5px;
      font-weight: 800;
      font-variant-numeric: tabular-nums;
    }

    .kpi-grid {
      display: grid;
      grid-template-columns: repeat(4, 1fr);
      gap: 16px;
      margin-bottom: 16px;
    }
    .kpi-card {
      border-radius: 20px;
      padding: 18px 20px;
      color: #ffffff;
      position: relative;
      overflow: hidden;
      box-shadow: 0 12px 28px rgba(15, 23, 42, 0.25);
      border: 1px solid rgba(255, 255, 255, 0.28);
      transition: transform 0.2s ease, box-shadow 0.2s ease;
    }
    .kpi-card:hover {
      transform: translateY(-2px);
      box-shadow: 0 16px 32px rgba(15, 23, 42, 0.32), 0 0 20px rgba(255, 215, 0, 0.3);
    }
    .kpi-card.blue-card { background: linear-gradient(135deg, #2563eb 0%, #3b82f6 55%, #60a5fa 100%); }
    .kpi-card.emerald-card { background: linear-gradient(135deg, #059669 0%, #10b981 55%, #34d399 100%); }
    .kpi-card.purple-card { background: linear-gradient(135deg, #6d28d9 0%, #8b5cf6 55%, #a855f7 100%); }
    .kpi-card.amber-card { background: linear-gradient(135deg, #d97706 0%, #f59e0b 55%, #fbbf24 100%); }

    .kpi-top-row {
      display: flex;
      align-items: center;
      gap: 10px;
      margin-bottom: 10px;
    }
    .kpi-icon-badge {
      width: 34px;
      height: 34px;
      border-radius: 10px;
      background: rgba(255, 255, 255, 0.22);
      display: inline-flex;
      align-items: center;
      justify-content: center;
      font-size: 16px;
      flex-shrink: 0;
    }
    .kpi-label {
      font-size: 11px;
      font-weight: 800;
      letter-spacing: 0.7px;
      text-transform: uppercase;
      opacity: 0.96;
    }
    .kpi-val {
      font-size: 28px;
      font-weight: 900;
      margin-bottom: 6px;
      line-height: 1.1;
      text-shadow: 0 2px 8px rgba(0, 0, 0, 0.15);
    }
    .kpi-note {
      font-size: 11.5px;
      font-weight: 600;
      opacity: 0.94;
    }
    .kpi-decor {
      position: absolute;
      right: 12px;
      bottom: 8px;
      font-size: 30px;
      opacity: 0.85;
      pointer-events: none;
      filter: drop-shadow(0 4px 10px rgba(0,0,0,0.2));
    }

    .tabs {
      display: flex;
      gap: 8px;
      margin-bottom: 18px;
      flex-wrap: nowrap;
      overflow-x: auto;
      padding: 6px;
      background: rgba(15, 23, 42, 0.64);
      backdrop-filter: blur(10px);
      border-radius: 16px;
      border: 1px solid rgba(255, 215, 0, 0.3);
    }
    .tab-btn {
      padding: 8px 14px;
      border-radius: 11px;
      border: none;
      background: transparent;
      color: rgba(255, 255, 255, 0.86);
      font-weight: 700;
      font-size: 12.5px;
      cursor: pointer;
      white-space: nowrap;
      flex-shrink: 0;
      transition: all 0.2s ease;
    }
    .tab-btn:hover {
      background: rgba(255, 255, 255, 0.12);
      color: #fff;
    }
    .tab-btn.active {
      background: linear-gradient(135deg, #e11d48, #be123c);
      color: #ffffff;
      box-shadow: 0 0 14px rgba(255, 215, 0, 0.4), 0 6px 16px rgba(225, 29, 72, 0.35);
    }

    .section { display: none; }
    .section.active { display: block; }

    .section[data-ny-theme="home"] .card { border-top: 4px solid #6366f1; }
    .section[data-ny-theme="students"] .card { border-top: 4px solid #3b82f6; }
    .section[data-ny-theme="teachers"] .card { border-top: 4px solid #10b981; }
    .section[data-ny-theme="finance"] .card { border-top: 4px solid #eab308; }
    .section[data-ny-theme="attendance"] .card { border-top: 4px solid #06b6d4; }
    .section[data-ny-theme="skills"] .card { border-top: 4px solid #e11d48; }
    .section[data-ny-theme="lessons"] .card { border-top: 4px solid #10b981; }
    .section[data-ny-theme="assignments"] .card { border-top: 4px solid #f97316; }
    .section[data-ny-theme="extra"] .card { border-top: 4px solid #dc2626; }
    .section[data-ny-theme="analytics"] .card { border-top: 4px solid #8b5cf6; }
    .section[data-ny-theme="close-month"] .card { border-top: 4px solid #e11d48; }
    .section[data-ny-theme="settings"] .card { border-top: 4px solid #0ea5e9; }

    .ny-section-ribbon {
      display: inline-flex;
      align-items: center;
      gap: 6px;
      font-size: 11px;
      font-weight: 800;
      padding: 4px 11px;
      border-radius: 99px;
      background: rgba(254, 243, 199, 0.92);
      color: #b45309;
      border: 1px solid rgba(245, 158, 11, 0.35);
      margin-bottom: 10px;
    }

    .card {
      background: var(--card);
      backdrop-filter: blur(12px);
      border-radius: 22px;
      padding: 22px 24px;
      margin-bottom: 18px;
      position: relative;
      overflow: hidden;
      border-left: 1.5px solid rgba(255, 215, 0, 0.55);
      border-right: 1.5px solid rgba(255, 215, 0, 0.55);
      border-bottom: 1.5px solid rgba(255, 215, 0, 0.55);
      box-shadow:
        0 14px 34px rgba(8, 16, 38, 0.22),
        0 0 18px rgba(255, 215, 0, 0.24),
        0 0 34px rgba(220, 38, 38, 0.14);
      animation: nyCardPulse 3.4s ease-in-out infinite;
    }

    .card::before {
      content: "";
      position: absolute;
      top: 0;
      left: -100%;
      width: 100%;
      height: 3.5px;
      background: linear-gradient(
        90deg,
        transparent,
        #ef4444,
        #ffd700,
        #22c55e,
        #38bdf8,
        #ffd700,
        transparent
      );
      animation: nyLightSlide 4.2s linear infinite;
      z-index: 4;
    }

    .card::after {
      content: "";
      position: absolute;
      top: -50%;
      left: -75%;
      width: 42%;
      height: 200%;
      background: linear-gradient(
        to right,
        rgba(255, 255, 255, 0) 0%,
        rgba(255, 245, 190, 0.24) 50%,
        rgba(255, 255, 255, 0) 100%
      );
      transform: rotate(25deg);
      animation: nyCardShimmer 6s ease-in-out infinite;
      pointer-events: none;
      z-index: 3;
    }

    @keyframes nyLightSlide {
      0% { left: -100%; }
      100% { left: 100%; }
    }
    @keyframes nyCardShimmer {
      0% { left: -75%; opacity: 0; }
      30% { opacity: 1; }
      65% { left: 135%; opacity: 0.85; }
      100% { left: 135%; opacity: 0; }
    }
    @keyframes nyCardPulse {
      0%, 100% {
        box-shadow:
          0 14px 34px rgba(8, 16, 38, 0.22),
          0 0 18px rgba(255, 215, 0, 0.24),
          0 0 32px rgba(220, 38, 38, 0.14);
      }
      50% {
        box-shadow:
          0 14px 34px rgba(8, 16, 38, 0.24),
          0 0 26px rgba(255, 215, 0, 0.42),
          0 0 44px rgba(34, 197, 94, 0.22);
      }
    }

    .ny-sparkle {
      position: absolute;
      pointer-events: none;
      font-size: 13px;
      color: #f59e0b;
      text-shadow: 0 0 8px rgba(255, 215, 0, 0.95);
      animation: nySparkleFloat 2.8s ease-in-out infinite;
      z-index: 5;
    }
    @keyframes nySparkleFloat {
      0%, 100% { transform: translateY(0) scale(0.85); opacity: 0.35; }
      50% { transform: translateY(-5px) scale(1.15); opacity: 1; }
    }

    @media (max-width: 768px) {
      .topbar, .sidebar, .tabs, .ny-banner, .card, .modal-box {
        backdrop-filter: none !important;
        -webkit-backdrop-filter: none !important;
      }
      .topbar {
        background: rgba(10, 18, 38, 0.97);
        position: static;
      }
      .sidebar {
        background: rgba(15, 23, 42, 0.94);
      }
      .tabs, .ny-banner {
        background: rgba(15, 23, 42, 0.92);
      }
      .card {
        background: var(--card);
        animation: none !important;
        box-shadow: 0 6px 18px rgba(8, 16, 38, 0.16) !important;
      }
      .card::before,
      .card::after,
      .ny-sparkle {
        display: none !important;
      }
      .brand-title,
      .brand-sub,
      .logo-santa-cap,
      .festive-bulb .bulb-glass,
      .mini-tree-blink {
        animation: none !important;
      }
      .kpi-card:hover,
      .quick-action-btn:hover,
      .btn-save-gradient:hover {
        transform: none !important;
      }
      table {
        display: block;
        overflow-x: auto;
        -webkit-overflow-scrolling: touch;
        white-space: nowrap;
      }
    }

    .quick-actions-grid {
      display: grid;
      grid-template-columns: repeat(4, 1fr);
      gap: 12px;
      margin-top: 12px;
    }
    .quick-action-btn {
      padding: 14px 16px;
      border-radius: 16px;
      border: 1.5px solid rgba(255, 215, 0, 0.4);
      background: var(--input-bg);
      color: var(--heading);
      font-size: 13px;
      font-weight: 800;
      cursor: pointer;
      display: flex;
      align-items: center;
      gap: 10px;
      text-align: left;
      transition: all 0.2s ease;
    }
    .quick-action-btn:hover {
      border-color: #2563eb;
      box-shadow: 0 0 14px rgba(255, 215, 0, 0.35);
      transform: translateY(-2px);
    }

    .settings-grid {
      display: grid;
      grid-template-columns: repeat(2, 1fr);
      gap: 16px;
      margin-top: 14px;
    }
    .settings-box {
      background: var(--input-bg);
      border: 1.5px solid var(--border);
      border-radius: 16px;
      padding: 18px;
      display: flex;
      flex-direction: column;
      justify-content: space-between;
      gap: 12px;
    }
    .settings-box-title {
      font-size: 15px;
      font-weight: 800;
      color: var(--heading);
      margin-bottom: 4px;
    }
    .settings-box-desc {
      font-size: 12.5px;
      color: var(--muted);
    }

    .form-hero-header {
      display: flex;
      justify-content: space-between;
      align-items: flex-start;
      gap: 16px;
      flex-wrap: wrap;
      margin-bottom: 16px;
    }
    .form-hero-sub {
      font-size: 12px;
      color: var(--muted);
      margin-top: 3px;
      font-weight: 600;
    }
    .calligraphy-note {
      font-family: 'Caveat', cursive;
      font-size: 26px;
      font-weight: 700;
      color: #334155;
      line-height: 1;
      transform: rotate(-2deg);
    }
    body.dark .calligraphy-note { color: #e2e8f0; }

    .card-header-flex {
      display: flex; justify-content: space-between; align-items: center;
      flex-wrap: wrap; gap: 12px; margin-bottom: 14px;
    }
    .card h2 { font-size: 19px; font-weight: 800; color: var(--heading); margin-bottom: 0; }
    .filter-bar { display: flex; gap: 10px; align-items: center; flex-wrap: wrap; }
    .filter-bar input, .filter-bar select { width: auto; min-width: 170px; padding: 9px 13px; font-size: 13px; }

    .grid-3 { display: grid; grid-template-columns: repeat(3, 1fr); gap: 14px 16px; }
    .grid-2 { display: grid; grid-template-columns: repeat(2, 1fr); gap: 14px 16px; }
    .grid-6 { display: grid; grid-template-columns: repeat(6, 1fr); gap: 12px; }

    .form-group { margin-bottom: 12px; }
    label { display: block; font-size: 12px; font-weight: 700; color: var(--heading); margin-bottom: 6px; }

    .input-with-ico {
      position: relative;
      display: flex;
      align-items: center;
    }
    .input-with-ico .field-ico {
      position: absolute;
      left: 12px;
      font-size: 14px;
      pointer-events: none;
      opacity: 0.75;
    }
    .input-with-ico input,
    .input-with-ico select {
      padding-left: 34px;
    }

    input, select, textarea {
      width: 100%; padding: 10px 14px; border-radius: 12px;
      border: 1.5px solid rgba(148, 163, 184, 0.35);
      background: var(--input-bg); color: var(--heading);
      font-size: 13.5px; font-weight: 600; outline: none;
    }
    input[type="checkbox"] { width: auto; }
    input:focus, select:focus, textarea:focus { border-color: #2563eb; }

    .bottom-form-row {
      display: grid;
      grid-template-columns: 1.15fr 1fr;
      gap: 16px;
      align-items: center;
      margin-top: 6px;
    }

    .upload-drop-box {
      border: 1.5px dashed rgba(100, 116, 139, 0.45);
      background: rgba(255, 255, 255, 0.78);
      border-radius: 14px;
      padding: 10px 14px;
      display: flex;
      align-items: center;
      gap: 12px;
      position: relative;
      cursor: pointer;
      min-height: 54px;
      transition: border-color 0.2s ease, background 0.2s ease, box-shadow 0.2s ease;
    }
    .upload-drop-box:hover {
      border-color: #2563eb;
      box-shadow: 0 0 12px rgba(37, 99, 235, 0.16);
    }
    body.dark .upload-drop-box {
      background: rgba(22, 32, 51, 0.82);
    }
    .upload-drop-box input[type="file"] {
      position: absolute;
      inset: 0;
      opacity: 0;
      cursor: pointer;
      width: 100%;
      height: 100%;
      z-index: 2;
    }
    .upload-cloud-ico {
      width: 34px; height: 34px; border-radius: 10px;
      background: rgba(37, 99, 235, 0.12); color: #2563eb;
      display: inline-flex; align-items: center; justify-content: center;
      font-size: 17px; flex-shrink: 0;
    }
    .upload-file-badge {
      width: 38px; height: 38px; border-radius: 10px;
      background: linear-gradient(135deg, rgba(37, 99, 235, 0.14), rgba(16, 185, 129, 0.16));
      color: #059669;
      display: none; align-items: center; justify-content: center;
      font-size: 18px; flex-shrink: 0; font-weight: 800;
    }

    .photo-preview-img {
      width: 40px; height: 40px; border-radius: 50%; object-fit: cover;
      border: 2px solid #e11d48; background: var(--input-bg); display: none; flex-shrink: 0;
    }
    .st-name-cell, .rank-st-cell { display: inline-flex; align-items: center; gap: 8px; }
    .st-avatar, .rank-st-avatar {
      width: 34px; height: 34px; border-radius: 50%; object-fit: cover;
      border: 1.5px solid var(--border); background: var(--input-bg); flex-shrink: 0;
    }

    .teacher-score-pill {
      display: inline-flex;
      align-items: center;
      gap: 4px;
      padding: 4px 10px;
      border-radius: 99px;
      font-weight: 800;
      font-size: 12px;
    }
    .score-high { background: #dcfce7; color: #15803d; }
    .score-mid { background: #fef3c7; color: #b45309; }
    .score-low { background: #f1f5f9; color: #475569; }

    .btn-save-gradient {
      width: 100%;
      height: 50px;
      border: 1px solid rgba(255, 215, 0, 0.55);
      border-radius: 14px;
      background: linear-gradient(90deg, #2563eb 0%, #6366f1 48%, #d946ef 100%);
      color: #ffffff;
      font-size: 15px;
      font-weight: 800;
      cursor: pointer;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      gap: 8px;
      box-shadow: 0 0 16px rgba(255, 215, 0, 0.35), 0 10px 24px rgba(99, 102, 241, 0.35);
      transition: transform 0.15s ease, box-shadow 0.2s ease;
    }
    .btn-save-gradient:hover {
      transform: translateY(-1px);
      box-shadow: 0 0 22px rgba(255, 215, 0, 0.6), 0 14px 28px rgba(99, 102, 241, 0.45);
    }

    .form-submit-row {
      margin-top: 8px;
    }

    .skill-preview-box {
      background: var(--input-bg); border: 1.5px solid var(--border); border-radius: 16px;
      padding: 14px 18px; margin-bottom: 16px;
      display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 10px;
    }
    .preview-score { font-size: 22px; font-weight: 800; color: #e11d48; }

    @keyframes fireGlow {
      0%, 100% {
        text-shadow: 0 0 6px rgba(249, 115, 22, 0.7), 0 0 14px rgba(239, 68, 68, 0.55);
        transform: scale(1);
      }
      50% {
        text-shadow: 0 0 12px rgba(251, 146, 60, 0.95), 0 0 24px rgba(220, 38, 38, 0.85);
        transform: scale(1.03);
      }
    }

    .flame-champion-box {
      background: linear-gradient(135deg, rgba(239, 68, 68, 0.14), rgba(245, 158, 11, 0.16));
      border: 1.5px solid rgba(249, 115, 22, 0.45);
      border-radius: 18px;
      padding: 14px 18px;
      margin-bottom: 16px;
      display: flex;
      justify-content: space-between;
      align-items: center;
      gap: 12px;
      flex-wrap: wrap;
    }
    .admin-top-left { display: flex; align-items: center; gap: 12px; }
    .admin-top-photo {
      width: 46px; height: 46px; border-radius: 50%; object-fit: cover;
      border: 2px solid #f97316; background: var(--input-bg); flex-shrink: 0; display: none;
    }
    .admin-top-letter {
      width: 46px; height: 46px; border-radius: 50%;
      background: linear-gradient(135deg, #ef4444, #f97316);
      color: #fff; font-size: 16px; font-weight: 900;
      display: inline-flex; align-items: center; justify-content: center; flex-shrink: 0;
    }
    .flame-label {
      font-size: 11px; font-weight: 800; letter-spacing: 0.8px; text-transform: uppercase; color: #ea580c;
    }
    .flame-student-name {
      font-size: 21px; font-weight: 900; color: #b91c1c;
      animation: fireGlow 1.5s ease-in-out infinite;
      display: inline-flex; align-items: center; gap: 6px;
    }
    body.dark .flame-student-name { color: #fdba74; }
    .flame-score-pill {
      background: linear-gradient(135deg, #ef4444, #f97316);
      color: #fff; font-weight: 800; font-size: 13px; padding: 7px 14px;
      border-radius: 99px; box-shadow: 0 6px 18px rgba(239, 68, 68, 0.28);
    }

    .btn-primary {
      background: linear-gradient(135deg, #3b5bfd, #2563eb); color: white;
      border: 1px solid rgba(255, 215, 0, 0.45);
      box-shadow: 0 0 12px rgba(255, 215, 0, 0.25);
      padding: 11px 22px; border-radius: 12px; font-weight: 700; cursor: pointer;
    }
    .btn-success {
      background: linear-gradient(135deg, #10b981, #059669); color: white;
      border: 1px solid rgba(255, 215, 0, 0.45);
      box-shadow: 0 0 12px rgba(255, 215, 0, 0.25);
      padding: 11px 20px; border-radius: 12px; font-weight: 700; cursor: pointer;
    }
    .btn-close-month {
      background: linear-gradient(135deg, #e11d48, #f97316); color: white; border: none;
      padding: 11px 20px; border-radius: 12px; font-weight: 700; cursor: pointer;
    }
    .btn-excel {
      background: linear-gradient(135deg, #16a34a, #15803d); color: white; border: none;
      padding: 9px 15px; border-radius: 11px; font-weight: 700; font-size: 12px; cursor: pointer;
    }
    .btn-clear-hist {
      background: linear-gradient(135deg, #dc2626, #991b1b); color: white; border: none;
      padding: 9px 14px; border-radius: 11px; font-weight: 700; font-size: 12px; cursor: pointer;
    }
    .btn-select {
      background: #fff1f2; color: #be123c; border: none;
      padding: 6px 11px; border-radius: 8px; font-weight: 700; font-size: 11px; cursor: pointer;
    }
    .btn-fee {
      background: #fef3c7; color: #b45309; border: none;
      padding: 6px 10px; border-radius: 8px; font-weight: 700; font-size: 11px; cursor: pointer; margin-right: 4px;
    }
    .btn-edit {
      background: #eff6ff; color: #2563eb; border: none;
      padding: 6px 10px; border-radius: 8px; font-weight: 700; font-size: 11px; cursor: pointer; margin-right: 4px;
    }
    .btn-del {
      background: #fee2e2; color: #b91c1c; border: none;
      padding: 6px 10px; border-radius: 8px; font-weight: 700; font-size: 11px; cursor: pointer;
    }
    table { width: 100%; border-collapse: collapse; margin-top: 8px; }
    th, td { padding: 11px 10px; text-align: left; font-size: 13px; border-bottom: 1px solid var(--row-border); vertical-align: middle; }
    th { color: var(--muted); font-weight: 700; }
    .badge-low { background: #fee2e2; color: #b91c1c; padding: 3px 8px; border-radius: 99px; font-size: 11px; font-weight: 700; }
    .badge-ok { background: #dcfce7; color: #15803d; padding: 3px 8px; border-radius: 99px; font-size: 11px; font-weight: 700; }
    .medal {
      display: inline-flex; width: 24px; height: 24px; border-radius: 50%;
      align-items: center; justify-content: center; font-weight: 800; font-size: 12px;
    }
    .m-1 { background: #fef3c7; color: #d97706; }
    .m-2 { background: #e2e8f0; color: #475569; }
    .m-3 { background: #ffedd5; color: #c2410c; }

    .att-toolbar-grid {
      display: grid;
      grid-template-columns: repeat(3, 1fr);
      gap: 14px;
      margin: 14px 0 14px;
      align-items: end;
    }
    .att-actions-row {
      display: flex;
      gap: 10px;
      flex-wrap: wrap;
      align-items: center;
      margin-bottom: 10px;
    }
    .btn-outline-soft {
      background: var(--input-bg);
      color: var(--heading);
      border: 1.5px solid rgba(148, 163, 184, 0.45);
      padding: 10px 16px;
      border-radius: 12px;
      font-weight: 700;
      font-size: 12.5px;
      cursor: pointer;
    }
    .btn-outline-soft:hover {
      border-color: #2563eb;
    }
    .day-group-list {
      display: flex;
      flex-direction: column;
      gap: 10px;
      margin-top: 8px;
    }
    .day-group-card {
      background: var(--input-bg);
      border: 1.5px solid rgba(148, 163, 184, 0.32);
      border-radius: 16px;
      overflow: hidden;
    }
    .day-group-header {
      padding: 13px 16px;
      display: flex;
      justify-content: space-between;
      align-items: center;
      gap: 12px;
      flex-wrap: wrap;
      cursor: pointer;
      user-select: none;
    }
    .day-group-header:hover {
      background: rgba(37, 99, 235, 0.05);
    }
    .day-group-title {
      font-size: 14px;
      font-weight: 800;
      color: var(--heading);
      display: flex;
      align-items: center;
      gap: 8px;
      flex-wrap: wrap;
    }
    .day-group-stats {
      display: flex;
      align-items: center;
      gap: 8px;
      flex-wrap: wrap;
      font-size: 12px;
      font-weight: 700;
    }
    .day-group-body {
      display: none;
      padding: 0 16px 14px;
      border-top: 1px solid var(--row-border);
    }
    .day-group-card.open .day-group-body {
      display: block;
    }
    .day-group-body table {
      margin-top: 8px;
    }
    .day-group-body th, .day-group-body td {
      padding: 8px 8px;
      font-size: 12.5px;
    }

    .modal-backdrop {
      position: fixed; inset: 0; background: rgba(15, 23, 42, 0.55);
      display: none; align-items: center; justify-content: center; z-index: 1000; padding: 16px;
    }
    .modal-backdrop.open { display: flex; }
    .modal-box {
      background: var(--card); backdrop-filter: blur(12px); color: var(--heading); border-radius: 22px; padding: 24px; width: 100%; max-width: 480px;
      max-height: 90vh; overflow-y: auto;
      box-shadow: 0 24px 60px rgba(0, 0, 0, 0.25); border: 1px solid var(--border);
    }
    .modal-actions { display: flex; justify-content: flex-end; gap: 10px; margin-top: 14px; position: sticky; bottom: 0; padding-top: 8px; }
    .btn-cancel {
      background: var(--input-bg); color: var(--text); border: 1px solid var(--border);
      padding: 11px 18px; border-radius: 12px; font-weight: 600; cursor: pointer;
    }
    .toast {
      position: fixed; bottom: 24px; right: 24px;
      background: #0f172a; color: #fff; padding: 14px 22px;
      border-radius: 14px; font-size: 14px; font-weight: 600;
      display: none; z-index: 1200;
    }

    @media (max-width: 1050px) {
      .kpi-grid { grid-template-columns: repeat(2, 1fr); }
      .quick-actions-grid { grid-template-columns: repeat(2, 1fr); }
      .bottom-form-row { grid-template-columns: 1fr; }
      .att-toolbar-grid { grid-template-columns: 1fr; }
    }
    @media (max-width: 820px) {
      .app-shell { flex-direction: column; }
      .sidebar {
        width: 100%;
        flex-direction: row;
        overflow-x: auto;
        padding: 10px 16px 4px;
        gap: 8px;
      }
      .side-nav-item {
        min-width: 84px;
        width: auto;
        flex-shrink: 0;
      }
      .container { padding: 12px 16px 28px; }
      .grid-3, .grid-2, .settings-grid { grid-template-columns: 1fr; }
      .grid-6 { grid-template-columns: repeat(2, 1fr); }
    }
  </style>
</head>
<body>

  <div class="ny-wallpaper-layer" id="wallpaperLayer" aria-hidden="true">
    <div class="ny-wallpaper-slide" id="wallpaperSlide" style="background-image: url('/1695368627_1-2.jpg');"></div>
  </div>
  <div class="ny-wallpaper-veil" aria-hidden="true"></div>
  <canvas id="fireworksCanvas"></canvas>
  <canvas id="snowCanvas"></canvas>

  <header class="topbar">
    <div class="brand-cluster">
      <div class="brand">
        <div class="logo-cap-wrap">
          <svg class="logo-santa-cap" viewBox="0 0 64 56" fill="none" xmlns="http://www.w3.org/2000/svg">
            <path d="M12 42C13 22 28 10 49 14C44 22 43 32 45 42H12Z" fill="#DC2626"/>
            <path d="M47 14C54 15 58 21 56 27C52 24 47 22 43 22L47 14Z" fill="#B91C1C"/>
            <rect x="8" y="39" width="40" height="10" rx="5" fill="#FFFFFF" stroke="#E2E8F0" stroke-width="1.5"/>
            <circle cx="56" cy="27" r="5.5" fill="#FFFFFF" stroke="#E2E8F0" stroke-width="1.5"/>
          </svg>
          <img src="/logo.jpg" alt="Empower Academy" class="brand-logo-img" onerror="this.style.display='none'" />
        </div>

        <div class="brand-title-wrap">
          <div class="brand-title">EMPOWER</div>
          <div class="brand-sub">ACADEMY</div>
        </div>
        <span class="admin-badge">🎄 NEW YEAR ADMIN</span>
      </div>

      <div class="top-santa-greeting" aria-hidden="true">
        <span class="top-santa-emoji">🎅</span>
        <span class="top-ny-script">Happy New Year!</span>
      </div>
    </div>

    <div class="top-festive-decor" aria-hidden="true">
      <div class="top-lights-row">
        <span class="festive-bulb" style="--twinkle-dur:0.9s; --twinkle-delay:0s;"><span class="bulb-cap"></span><span class="bulb-glass bulb-red"></span></span>
        <span class="festive-bulb" style="--twinkle-dur:1.15s; --twinkle-delay:0.2s;"><span class="bulb-cap"></span><span class="bulb-glass bulb-gold"></span></span>
        <span class="festive-bulb" style="--twinkle-dur:0.85s; --twinkle-delay:0.4s;"><span class="bulb-cap"></span><span class="bulb-glass bulb-green"></span></span>
        <span class="festive-bulb" style="--twinkle-dur:1.25s; --twinkle-delay:0.1s;"><span class="bulb-cap"></span><span class="bulb-glass bulb-cyan"></span></span>
        <span class="festive-bulb" style="--twinkle-dur:0.95s; --twinkle-delay:0.5s;"><span class="bulb-cap"></span><span class="bulb-glass bulb-pink"></span></span>
        <span class="festive-bulb" style="--twinkle-dur:1.1s; --twinkle-delay:0.3s;"><span class="bulb-cap"></span><span class="bulb-glass bulb-gold"></span></span>
        <span class="festive-bulb" style="--twinkle-dur:0.88s; --twinkle-delay:0.6s;"><span class="bulb-cap"></span><span class="bulb-glass bulb-red"></span></span>
        <span class="festive-bulb" style="--twinkle-dur:1.2s; --twinkle-delay:0.15s;"><span class="bulb-cap"></span><span class="bulb-glass bulb-green"></span></span>
        <span class="festive-bulb" style="--twinkle-dur:1.0s; --twinkle-delay:0.45s;"><span class="bulb-cap"></span><span class="bulb-glass bulb-cyan"></span></span>
        <span class="festive-bulb" style="--twinkle-dur:1.18s; --twinkle-delay:0.25s;"><span class="bulb-cap"></span><span class="bulb-glass bulb-gold"></span></span>
      </div>
      <div class="top-trees-row">
        <span class="mini-tree-blink" style="--tree-delay:0s;">🎄</span>
        <span class="mini-tree-blink" style="--tree-delay:0.3s;">🌲</span>
        <span class="mini-tree-blink" style="--tree-delay:0.6s;">🎄</span>
        <span class="mini-tree-blink" style="--tree-delay:0.9s;">🌲</span>
        <span class="mini-tree-blink" style="--tree-delay:1.2s;">🎄</span>
        <span class="mini-tree-blink" style="--tree-delay:0.4s;">🌲</span>
        <span class="mini-tree-blink" style="--tree-delay:0.8s;">🎄</span>
      </div>
    </div>

    <div class="top-actions">
      <button type="button" class="auto-refresh-btn" id="cycleRefreshBtn" title="Avto-yangilanish vaqtini almashtirish (15s - 240s)">⏱️ Auto: 20s</button>
      <button class="logout-btn" id="logoutBtn" data-i18n="logout">Chiqish</button>
      <button type="button" class="profile-logo-btn" title="Empower Academy" onclick="activateSection('extraTab')">
        <img src="/logo.jpg" alt="Empower Academy" onerror="this.style.display='none'" />
      </button>
    </div>
  </header>

  <div class="app-shell">
    <aside class="sidebar" aria-label="Asosiy menyu">
      <button type="button" class="side-nav-item active" data-sync-tab="homeDashboardTab">
        <span class="side-ico">🏠</span>
        <span>Bosh sahifa</span>
      </button>
      <button type="button" class="side-nav-item" data-sync-tab="studentsTab">
        <span class="side-ico">👥</span>
        <span>O‘quvchilar</span>
      </button>
      <button type="button" class="side-nav-item" data-sync-tab="teachersTab">
        <span class="side-ico">👨‍🏫</span>
        <span>Ustozlar</span>
      </button>
      <button type="button" class="side-nav-item" data-sync-tab="lessonsTab">
        <span class="side-ico">📚</span>
        <span>Kurslar</span>
      </button>
      <button type="button" class="side-nav-item" data-sync-tab="analyticsTab">
        <span class="side-ico">📊</span>
        <span>Hisobotlar</span>
      </button>
      <button type="button" class="side-nav-item" data-sync-tab="settingsTab">
        <span class="side-ico">⚙️</span>
        <span>Sozlamalar</span>
      </button>
      <a href="https://t.me/empoweracademy_support" target="_blank" rel="noopener noreferrer" class="side-nav-item tg-help-link" title="Telegram yordam markazi: @empoweracademy_support">
        <span class="side-ico">🎧</span>
        <span>Yordam</span>
      </a>
    </aside>

    <div class="container">
      <div class="ny-banner">
        <div class="ny-banner-text">
          <span>🎆</span>
          <span>Yangi Yil bayram muhiti faol — salyutlar, bayram foni va yaltilovchi qor parchalari!</span>
        </div>
        <div class="ny-banner-right">
          <div class="refresh-status-pill" id="refreshCountdownBadge">⏳ 20s • Auto: 20s</div>
          <div class="ny-banner-pill">🖼️ Doimiy fon (1/1)</div>
        </div>
      </div>

      <div class="kpi-grid">
        <div class="kpi-card blue-card">
          <div class="kpi-top-row">
            <span class="kpi-icon-badge">👥</span>
            <div class="kpi-label" data-i18n="kpiTotalStudents">JAMI O‘QUVCHILAR</div>
          </div>
          <div class="kpi-val" id="kpiTotalStudents">0</div>
          <div class="kpi-note" data-i18n="kpiActiveBase">▲ Faol o‘quvchilar bazasi</div>
          <span class="kpi-decor" aria-hidden="true">❄️</span>
        </div>

        <div class="kpi-card emerald-card">
          <div class="kpi-top-row">
            <span class="kpi-icon-badge">💳</span>
            <div class="kpi-label" data-i18n="kpiTotalIncome">JAMI KASSA KIRIM</div>
          </div>
          <div class="kpi-val" id="kpiTotalIncome">0 so‘m</div>
          <div class="kpi-note" data-i18n="kpiPaidNote">▲ Hisobga tushgan to‘lovlar</div>
          <span class="kpi-decor" aria-hidden="true">🎁</span>
        </div>

        <div class="kpi-card purple-card">
          <div class="kpi-top-row">
            <span class="kpi-icon-badge">📈</span>
            <div class="kpi-label" data-i18n="kpiAvgScore">MARKAZ O‘RTACHA BALLI</div>
          </div>
          <div class="kpi-val" id="kpiAvgScore">0%</div>
          <div class="kpi-note" data-i18n="kpiSkillsNote">▲ Barcha fanlar kesimida</div>
          <span class="kpi-decor" aria-hidden="true">🏆</span>
        </div>

        <div class="kpi-card amber-card">
          <div class="kpi-top-row">
            <span class="kpi-icon-badge">⭐</span>
            <div class="kpi-label" data-i18n="kpiLowBalance">BALANSI KAM O‘QUVCHILAR</div>
          </div>
          <div class="kpi-val" id="kpiLowBalance">0</div>
          <div class="kpi-note" data-i18n="kpiLowNote">▲ To‘lov eslatmasi kerak</div>
          <span class="kpi-decor" aria-hidden="true">🕒</span>
        </div>
      </div>

      <div class="tabs">
        <button class="tab-btn active" data-tab="homeDashboardTab">Bosh sahifa</button>
        <button class="tab-btn" data-tab="studentsTab" data-i18n="tabStudents">O‘quvchilar</button>
        <button class="tab-btn" data-tab="teachersTab" data-i18n="tabTeachers">O‘qituvchilar</button>
        <button class="tab-btn" data-tab="financeTab" data-i18n="tabFinance">Balans & Buxgalteriya</button>
        <button class="tab-btn" data-tab="attendanceTab" data-i18n="tabAttendance">Davomat</button>
        <button class="tab-btn" data-tab="skillsTab" data-i18n="tabSkills">Bilim & Reyting</button>
        <button class="tab-btn" data-tab="lessonsTab" data-i18n="tabLessons">Darsliklar</button>
        <button class="tab-btn" data-tab="assignmentsTab" data-i18n="tabAssignments">Vazifalar & Baholash</button>
        <button class="tab-btn" data-tab="extraTab" data-i18n="tabExtra">E’lonlar & Jadval</button>
        <button class="tab-btn" data-tab="analyticsTab" data-i18n="tabAnalytics">Statistika</button>
        <button class="tab-btn" data-tab="closeMonthTab" data-i18n="tabCloseMonth">Oy yopish</button>
        <button class="tab-btn" data-tab="settingsTab">Sozlamalar</button>
      </div>

      <!-- 0. BOSH SAHIFA -->
      <div id="homeDashboardTab" class="section active" data-ny-theme="home">
        <div class="card">
          <div class="ny-section-ribbon">🏠 Bosh sahifa — Markaz boshqaruv paneli</div>
          <div class="form-hero-header">
            <div>
              <h2>Empower Academy — Tezkor Dashboard</h2>
              <div class="form-hero-sub">Asosiy ko‘rsatkichlar, tezkor amallar va so‘nggi yangilanishlar</div>
            </div>
            <div class="calligraphy-note" aria-hidden="true">Yangi Yil — yangi yutuqlar... ✦</div>
          </div>

          <div class="quick-actions-grid">
            <button type="button" class="quick-action-btn" onclick="activateSection('studentsTab')">
              <span>👤</span>
              <span>O‘quvchi qo‘shish</span>
            </button>
            <button type="button" class="quick-action-btn" onclick="activateSection('teachersTab')">
              <span>👨‍🏫</span>
              <span>Ustozlar & Ballari</span>
            </button>
            <button type="button" class="quick-action-btn" onclick="activateSection('attendanceTab')">
              <span>📋</span>
              <span>Davomat olish</span>
            </button>
            <a href="https://t.me/empoweracademy_support" target="_blank" rel="noopener noreferrer" class="quick-action-btn" style="text-decoration:none;">
              <span>✈️</span>
              <span>Yordam (@empoweracademy_support)</span>
            </a>
          </div>
        </div>

        <div class="grid-2">
          <div class="card">
            <div class="ny-section-ribbon">🏆 Top o‘quvchilar</div>
            <h2>Reytingda yetakchi o‘quvchilar</h2>
            <table>
              <thead><tr><th>#</th><th>O‘quvchi</th><th>Daraja</th><th>O‘rtacha ball</th></tr></thead>
              <tbody id="homeTopStudentsBody"></tbody>
            </table>
          </div>

          <div class="card">
            <div class="ny-section-ribbon">👨‍🏫 Top ustozlar reytingi</div>
            <h2>O‘qituvchilar samaradorlik ballari</h2>
            <table>
              <thead><tr><th>#</th><th>O‘qituvchi</th><th>O‘quvchilari</th><th>Ustoz balli</th></tr></thead>
              <tbody id="homeTopTeachersBody"></tbody>
            </table>
          </div>
        </div>

        <div class="card">
          <div class="ny-section-ribbon">💳 So‘nggi kassa amallari</div>
          <h2>Oxirgi moliyaviy harakatlar</h2>
          <table>
            <thead><tr><th>O‘quvchi</th><th>Turi</th><th>Summa</th><th>Sana</th></tr></thead>
            <tbody id="homeRecentTxBody"></tbody>
          </table>
        </div>
      </div>

      <!-- 1. O'QUVCHILAR -->
      <div id="studentsTab" class="section" data-ny-theme="students">
        <div class="card">
          <div class="form-hero-header">
            <div>
              <div class="ny-section-ribbon">🎄 Yangi Yil — O‘quvchilar bo‘limi</div>
              <h2 data-i18n="addStudentTitle">Yangi o‘quvchini ro‘yxatdan o‘tkazish</h2>
              <div class="form-hero-sub">Iste’dodli bolajonlar uchun yangi imkoniyat</div>
            </div>
            <div class="calligraphy-note" aria-hidden="true">Kelajak uchun birinchi qadam... ♡</div>
          </div>

          <form id="addStudentForm">
            <div class="grid-3">
              <div class="form-group">
                <label data-i18n="lblFullName">Ism Familiya</label>
                <div class="input-with-ico">
                  <span class="field-ico">👤</span>
                  <input type="text" id="stName" placeholder="Jasur Karimov" required />
                </div>
              </div>
              <div class="form-group">
                <label data-i18n="lblUsername">Login</label>
                <div class="input-with-ico">
                  <span class="field-ico">@</span>
                  <input type="text" id="stUser" placeholder="jasur" required />
                </div>
              </div>
              <div class="form-group">
                <label data-i18n="lblPassword">Parol</label>
                <div class="input-with-ico">
                  <span class="field-ico">🔒</span>
                  <input type="text" id="stPass" placeholder="12345" required />
                </div>
              </div>
              <div class="form-group">
                <label data-i18n="lblLevel">Daraja</label>
                <div class="input-with-ico">
                  <span class="field-ico">🎓</span>
                  <select id="stLevel" class="academy-level-select" data-group-target="stGroup">
                    <option value="Starter" selected>Starter</option>
                    <option value="Beginner">Beginner</option>
                    <option value="Elementary (A1)">Elementary (A1)</option>
                    <option value="Pre-Intermediate">Pre-Intermediate</option>
                    <option value="Intermediate (A2)">Intermediate (A2)</option>
                    <option value="CEFR">CEFR</option>
                    <option value="Prime">Prime</option>
                  </select>
                </div>
              </div>
              <div class="form-group">
                <label data-i18n="lblGroup">Guruh kodi</label>
                <div class="input-with-ico">
                  <span class="field-ico">👥</span>
                  <input type="text" id="stGroup" list="groupCodesDatalist" value="1001" placeholder="Masalan: 1001 yoki 1001, 1002" />
                </div>
              </div>
              <div class="form-group">
                <label data-i18n="lblFee">Oylik to‘lov (so‘m)</label>
                <div class="input-with-ico">
                  <span class="field-ico">🪙</span>
                  <input type="number" id="stFee" value="100000" />
                </div>
              </div>
            </div>

            <div class="form-group" style="margin-bottom:0;">
              <label data-i18n="lblPhoto">O‘quvchi rasmi (Profil uchun)</label>
              <div class="bottom-form-row">
                <div class="upload-drop-box">
                  <span class="upload-cloud-ico" id="stCloudIco">☁️</span>
                  <img id="stPhotoPreview" alt="Rasm ko‘rinishi" class="photo-preview-img" />
                  <div style="min-width:0; flex:1;">
                    <div id="stPhotoName" style="font-size:12.5px; font-weight:700; color:var(--heading); white-space:nowrap; overflow:hidden; text-overflow:ellipsis;">Rasm yuklash yoki fayl tanlash</div>
                    <div style="font-size:11px; color:var(--muted);">JPG, PNG • Maks. 2MB</div>
                  </div>
                  <input type="file" id="stPhoto" accept="image/*" />
                </div>

                <button type="submit" class="btn-save-gradient">
                  <span>➤</span>
                  <span data-i18n="btnAddStudent">Saqlash</span>
                </button>
              </div>
            </div>
          </form>
        </div>

        <div class="card">
          <div class="ny-section-ribbon">🎁 O‘quvchilar bazasi</div>
          <div class="card-header-flex">
            <h2 data-i18n="allStudentsTitle">Barcha o‘quvchilar ro‘yxati</h2>
            <div class="filter-bar">
              <input type="text" id="searchStudentInput" placeholder="Ism, login yoki guruh kodi..." />
              <select id="filterLevelSelect">
                <option value="ALL">ALL</option>
                <option value="Starter">Starter</option>
                <option value="Beginner">Beginner</option>
                <option value="Elementary (A1)">Elementary (A1)</option>
                <option value="Pre-Intermediate">Pre-Intermediate</option>
                <option value="Intermediate (A2)">Intermediate (A2)</option>
                <option value="CEFR">CEFR</option>
                <option value="Prime">Prime</option>
              </select>
              <button type="button" class="btn-excel" id="exportStudentsExcelBtn" data-i18n="btnExcel">Excel (.xls) yuklash</button>
            </div>
          </div>
          <table>
            <thead>
              <tr><th>ID</th><th>Ism Familiya</th><th>Login</th><th>Level</th><th>Group</th><th>Balance</th><th>Score</th><th>Actions</th></tr>
            </thead>
            <tbody id="studentsTableBody"></tbody>
          </table>
        </div>
      </div>

      <!-- 2. O'QITUVCHILAR VA USTOZ BALLARI -->
      <div id="teachersTab" class="section" data-ny-theme="teachers">
        <div class="card">
          <div class="form-hero-header">
            <div>
              <div class="ny-section-ribbon">❄️ Yangi Yil — Ustozlar jamoasi</div>
              <h2 data-i18n="addTeacherTitle">Yangi o‘qituvchi qo‘shish</h2>
              <div class="form-hero-sub">Tajribali ustozlarni bazaga biriktirish</div>
            </div>
            <div class="calligraphy-note" aria-hidden="true">Bilim ulashuvchi ustozlar... ✦</div>
          </div>

          <form id="addTeacherForm">
            <div class="grid-3">
              <div class="form-group">
                <label data-i18n="lblFullName">Ism Familiya</label>
                <div class="input-with-ico">
                  <span class="field-ico">👨‍🏫</span>
                  <input type="text" id="tchName" placeholder="Azizbek Ustoz" required />
                </div>
              </div>
              <div class="form-group">
                <label data-i18n="lblUsername">Login</label>
                <div class="input-with-ico">
                  <span class="field-ico">@</span>
                  <input type="text" id="tchUser" placeholder="ustoz1" required />
                </div>
              </div>
              <div class="form-group">
                <label data-i18n="lblPassword">Parol</label>
                <div class="input-with-ico">
                  <span class="field-ico">🔒</span>
                  <input type="text" id="tchPass" placeholder="12345" required />
                </div>
              </div>
            </div>

            <div class="form-group" style="margin-bottom:0;">
              <div class="bottom-form-row">
                <div>
                  <label data-i18n="lblPhone">Telefon nomer</label>
                  <div class="input-with-ico">
                    <span class="field-ico">📞</span>
                    <input type="text" id="tchPhone" placeholder="+998 90 123 45 67" />
                  </div>
                </div>

                <div>
                  <label data-i18n="lblTeacherPhoto">O‘qituvchi rasmi</label>
                  <div class="upload-drop-box">
                    <span class="upload-cloud-ico" id="tchCloudIco">☁️</span>
                    <img id="tchPhotoPreview" alt="Rasm ko‘rinishi" class="photo-preview-img" />
                    <div style="min-width:0; flex:1;">
                      <div id="tchPhotoName" style="font-size:12.5px; font-weight:700; color:var(--heading); white-space:nowrap; overflow:hidden; text-overflow:ellipsis;">Rasm yuklash yoki fayl tanlash</div>
                      <div style="font-size:11px; color:var(--muted);">JPG, PNG • Maks. 2MB</div>
                    </div>
                    <input type="file" id="tchPhoto" accept="image/*" />
                  </div>
                </div>
              </div>

              <div class="form-submit-row" style="margin-top:14px;">
                <button type="submit" class="btn-save-gradient">
                  <span>➤</span>
                  <span data-i18n="btnAddTeacher">+ O‘qituvchini qo‘shish</span>
                </button>
              </div>
            </div>
          </form>
        </div>

        <div class="card">
          <div class="ny-section-ribbon">🌟 Ustozlar ro‘yxati va reyting ballari</div>
          <div class="card-header-flex">
            <h2 data-i18n="allTeachersTitle">Barcha o‘qituvchilar ro‘yxati va ballari</h2>
            <button type="button" class="btn-excel" id="exportTeachersExcelBtn" data-i18n="btnExcel">Excel (.xls) yuklash</button>
          </div>
          <table>
            <thead>
              <tr>
                <th>ID</th>
                <th>Rasm</th>
                <th>Ism Familiya</th>
                <th>Login</th>
                <th>Telefon nomer</th>
                <th>Guruhlari</th>
                <th>O‘quvchilar</th>
                <th>Ustoz Balli</th>
                <th>Amal</th>
              </tr>
            </thead>
            <tbody id="teachersTableBody"></tbody>
          </table>
        </div>

        <!-- O'QITUVCHIGA DARS O'TISH JADVALI TUZISH -->
        <div class="card">
          <div class="form-hero-header">
            <div>
              <div class="ny-section-ribbon">🗓️ Ustoz dars o‘tish jadvali</div>
              <h2>O‘qituvchiga dars o‘tish jadvali tuzish</h2>
              <div class="form-hero-sub">Ustozga biriktirilgan guruh kodi, dars kunlari, vaqti va xonasini belgilash</div>
            </div>
            <div class="calligraphy-note" aria-hidden="true">Aniq reja — sifatli dars... ✦</div>
          </div>

          <form id="teacherScheduleForm">
            <div class="grid-3">
              <div class="form-group">
                <label for="tschTeacherSelect">O‘qituvchini tanlang</label>
                <div class="input-with-ico">
                  <span class="field-ico">👨‍🏫</span>
                  <select id="tschTeacherSelect" required>
                    <option value="">O‘qituvchini tanlang...</option>
                  </select>
                </div>
              </div>
              <div class="form-group">
                <label for="tschLevel">Daraja</label>
                <div class="input-with-ico">
                  <span class="field-ico">🎓</span>
                  <select id="tschLevel" class="academy-level-select" data-group-target="tschGroup">
                    <option value="Starter" selected>Starter</option>
                    <option value="Beginner">Beginner</option>
                    <option value="Elementary (A1)">Elementary (A1)</option>
                    <option value="Pre-Intermediate">Pre-Intermediate</option>
                    <option value="Intermediate (A2)">Intermediate (A2)</option>
                    <option value="CEFR">CEFR</option>
                    <option value="Prime">Prime</option>
                  </select>
                </div>
              </div>
              <div class="form-group">
                <label for="tschGroup">Guruh kodi</label>
                <div class="input-with-ico">
                  <span class="field-ico">👥</span>
                  <input type="text" id="tschGroup" list="groupCodesDatalist" value="1001" placeholder="1001, 1002, 2001..." required />
                </div>
              </div>
              <div class="form-group">
                <label for="tschDays">Dars kunlari</label>
                <div class="input-with-ico">
                  <span class="field-ico">📅</span>
                  <input type="text" id="tschDays" placeholder="Dush / Chor / Jum" required />
                </div>
              </div>
              <div class="form-group">
                <label for="tschTime">Dars vaqti</label>
                <div class="input-with-ico">
                  <span class="field-ico">⏰</span>
                  <input type="text" id="tschTime" placeholder="14:00 - 15:30" required />
                </div>
              </div>
              <div class="form-group">
                <label for="tschRoom">Xona</label>
                <div class="input-with-ico">
                  <span class="field-ico">🚪</span>
                  <input type="text" id="tschRoom" placeholder="203-xona" />
                </div>
              </div>
            </div>

            <div class="form-group">
              <label for="tschNote">Izoh (ixtiyoriy)</label>
              <input type="text" id="tschNote" placeholder="Masalan: Speaking va Grammar darsi" />
            </div>

            <div class="form-submit-row">
              <button type="submit" class="btn-save-gradient">
                <span>➤</span>
                <span>Dars jadvalini saqlash</span>
              </button>
            </div>
          </form>
        </div>

        <div class="card">
          <div class="ny-section-ribbon">📋 Tuzilgan ustoz jadvallari</div>
          <div class="card-header-flex">
            <h2>O‘qituvchilar dars o‘tish jadvallari ro‘yxati</h2>
            <div class="filter-bar">
              <select id="filterTeacherScheduleSelect">
                <option value="">Barcha o‘qituvchilar</option>
              </select>
            </div>
          </div>
          <table>
            <thead>
              <tr>
                <th>#</th>
                <th>O‘qituvchi</th>
                <th>Guruh</th>
                <th>Kunlari</th>
                <th>Vaqti</th>
                <th>Xona / Izoh</th>
                <th>Amal</th>
              </tr>
            </thead>
            <tbody id="teacherSchedulesBody"></tbody>
          </table>
        </div>
      </div>

      <!-- 3. BALANS & BUXGALTERIYA -->
      <div id="financeTab" class="section" data-ny-theme="finance">
        <div class="card">
          <div class="ny-section-ribbon">🪙 Yangi Yil — Kassa va hisob-kitob</div>
          <h2 data-i18n="balanceFormTitle">Balansni to‘ldirish yoki yechish</h2>
          <form id="balanceForm" style="margin-top:14px;">
            <div class="grid-3">
              <div class="form-group"><label data-i18n="lblSelectStudent">O‘quvchini tanlang</label><select id="finStudentSelect"></select></div>
              <div class="form-group">
                <label data-i18n="lblTxType">Amal turi</label>
                <select id="finType">
                  <option value="deposit">Deposit (+)</option>
                  <option value="charge">Charge (-)</option>
                </select>
              </div>
              <div class="form-group"><label data-i18n="lblAmount">Summa (so‘m)</label><input type="number" id="finAmount" placeholder="100000" required /></div>
            </div>
            <div class="form-group"><label data-i18n="lblDesc">Izoh</label><input type="text" id="finDesc" placeholder="..." /></div>
            <div class="form-submit-row">
              <button type="submit" class="btn-save-gradient">
                <span>➤</span>
                <span data-i18n="btnSave">Saqlash</span>
              </button>
            </div>
          </form>
        </div>

        <div class="card">
          <div class="ny-section-ribbon">💳 Kunlik operatsiyalar tarixi</div>
          <div class="card-header-flex">
            <div>
              <h2 data-i18n="txHistoryTitle">Oxirgi buxgalteriya operatsiyalari (Kun bo‘yicha ixcham)</h2>
              <div class="form-hero-sub">Sana qatorini bossangiz, o‘sha kundagi to‘lov va yechimlar ochiladi</div>
            </div>
            <div class="filter-bar">
              <input type="date" id="txHistoryDateFilter" title="Sana bo‘yicha filter" />
              <button type="button" class="btn-outline-soft" id="resetTxHistoryFilterBtn" style="padding:8px 12px;">Tozalash</button>
              <button type="button" class="btn-excel" id="exportFinanceExcelBtn" data-i18n="btnExcel">Excel (.xls) yuklash</button>
              <button type="button" class="btn-clear-hist" onclick="openClearModal('transactions')" data-i18n="btnClearHistory">Tarixni tozalash</button>
            </div>
          </div>
          <div id="dailyTransactionsHistoryList" class="day-group-list"></div>
        </div>
      </div>

      <!-- 4. DAVOMAT -->
      <div id="attendanceTab" class="section" data-ny-theme="attendance">
        <div class="card">
          <div class="ny-section-ribbon">🏫 Sinf bo‘yicha davomat</div>
          <h2>Sinf / Guruh bo‘yicha davomat olish</h2>
          <div class="form-hero-sub">Avval sinf (guruh) va sanani tanlang — faqat shu sinf o‘quvchilari chiqadi</div>

          <div class="att-toolbar-grid">
            <div class="form-group" style="margin-bottom:0;">
              <label for="attClassSelect">Sinf / Guruh</label>
              <select id="attClassSelect">
                <option value="ALL">Barcha sinflar</option>
              </select>
            </div>

            <div class="form-group" style="margin-bottom:0;">
              <label for="bulkAttDate" data-i18n="lblDate">Sana</label>
              <input type="date" id="bulkAttDate" />
            </div>

            <div class="form-group" style="margin-bottom:0;">
              <button type="button" class="btn-success" id="saveBulkAttBtn" style="width:100%;" data-i18n="btnSaveBulk">Sinf davomatini saqlash</button>
            </div>
          </div>

          <div class="att-actions-row">
            <button type="button" class="btn-outline-soft" id="markAllPresentBtn">✅ Barchasini Present</button>
            <button type="button" class="btn-outline-soft" id="markAllAbsentBtn">❌ Barchasini Absent</button>
            <span id="attClassCountBadge" class="badge-ok" style="margin-left:auto;">0 ta o‘quvchi</span>
          </div>

          <table>
            <thead><tr><th>Student</th><th>Group</th><th>Level</th><th>Status</th></tr></thead>
            <tbody id="bulkAttendanceBody"></tbody>
          </table>
        </div>

        <div class="card">
          <div class="ny-section-ribbon">👤 Bir odamni belgilash</div>
          <h2 data-i18n="singleAttTitle">Bitta o‘quvchiga davomat</h2>
          <form id="singleAttForm" style="margin-top:14px;">
            <div class="grid-3">
              <div class="form-group"><label data-i18n="lblSelectStudent">O‘quvchini tanlang</label><select id="singleAttStudent"></select></div>
              <div class="form-group"><label data-i18n="lblDate">Sana</label><input type="date" id="singleAttDate" /></div>
              <div class="form-group">
                <label data-i18n="lblStatus">Holati</label>
                <select id="singleAttStatus">
                  <option value="present">present</option>
                  <option value="absent">absent</option>
                  <option value="excused">excused</option>
                </select>
              </div>
            </div>
            <div class="form-submit-row">
              <button type="submit" class="btn-save-gradient">
                <span>➤</span>
                <span data-i18n="btnSave">Saqlash</span>
              </button>
            </div>
          </form>
        </div>

        <div class="card">
          <div class="ny-section-ribbon">📅 Kunlik davomat tarixi</div>
          <div class="card-header-flex">
            <div>
              <h2>Davomat tarixi (Kun bo‘yicha ixcham)</h2>
              <div class="form-hero-sub">Kun qatorini bossangiz, o‘sha kundagi o‘quvchilar ro‘yxati ochiladi</div>
            </div>
            <div class="filter-bar">
              <input type="date" id="attHistoryDateFilter" title="Sana bo‘yicha filter" />
              <select id="attHistoryGroupFilter" title="Guruh bo‘yicha filter">
                <option value="ALL">Barcha guruhlar</option>
              </select>
              <button type="button" class="btn-outline-soft" id="resetAttHistoryFilterBtn" style="padding:8px 12px;">Tozalash</button>
              <button type="button" class="btn-excel" id="exportAttendanceExcelBtn" data-i18n="btnExcel">Excel (.xls) yuklash</button>
              <button type="button" class="btn-clear-hist" onclick="openClearModal('attendance')" data-i18n="btnClearHistory">Tarixni tozalash</button>
            </div>
          </div>

          <div id="dailyAttendanceHistoryList" class="day-group-list"></div>
        </div>
      </div>

      <!-- 5. BILIM & REYTING -->
      <div id="skillsTab" class="section" data-ny-theme="skills">
        <div class="card">
          <div class="ny-section-ribbon">🏆 Yangi Yil — Bilim va yutuqlar</div>
          <h2 data-i18n="skillsFormTitle">Bilim ballarini yangilash (0 - 100)</h2>
          <div class="skill-preview-box" style="margin-top:14px;">
            <div>
              <div style="font-size:12px; color:var(--muted); font-weight:700;" data-i18n="lblSelectedPreview">TANLANGAN O‘QUVCHI KO‘RSATKICHI</div>
              <div id="previewStudentName" style="font-size:16px; font-weight:800; margin-top:2px;">-</div>
            </div>
            <div style="text-align:right;">
              <span class="preview-score" id="previewAvgScore">0%</span>
              <div id="previewStatusTag" style="font-size:12px; font-weight:700; color:#2563eb;">-</div>
            </div>
          </div>

          <form id="skillsForm">
            <div class="form-group" style="max-width: 360px;">
              <label data-i18n="lblSelectStudent">O‘quvchini tanlang</label>
              <select id="skStudentSelect"></select>
            </div>
            <div class="grid-6">
              <div class="form-group"><label>Grammar</label><input type="number" id="skGrammar" class="skill-input" min="0" max="100" required /></div>
              <div class="form-group"><label>Listening</label><input type="number" id="skListening" class="skill-input" min="0" max="100" required /></div>
              <div class="form-group"><label>Reading</label><input type="number" id="skReading" class="skill-input" min="0" max="100" required /></div>
              <div class="form-group"><label>Vocabulary</label><input type="number" id="skVocabulary" class="skill-input" min="0" max="100" required /></div>
              <div class="form-group"><label>Writing</label><input type="number" id="skWriting" class="skill-input" min="0" max="100" required /></div>
              <div class="form-group"><label>Speaking</label><input type="number" id="skSpeaking" class="skill-input" min="0" max="100" required /></div>
            </div>
            <div class="form-submit-row">
              <button type="submit" class="btn-save-gradient">
                <span>➤</span>
                <span data-i18n="btnSave">Saqlash</span>
              </button>
            </div>
          </form>
        </div>

        <div class="card">
          <div class="ny-section-ribbon">🥇 Reyting jadvali</div>
          <h2 data-i18n="rankingTableTitle">O‘quvchilar bilim reytingi va o‘rtacha ballar jadvali</h2>
          <table>
            <thead>
              <tr>
                <th>#</th><th>Student</th><th>Level</th>
                <th>Grammar</th><th>Listening</th><th>Reading</th><th>Vocab</th><th>Writing</th><th>Speaking</th>
                <th>Average</th><th>Action</th>
              </tr>
            </thead>
            <tbody id="skillsRankingBody"></tbody>
          </table>
        </div>

        <div class="card">
          <div class="ny-section-ribbon">🕒 Kunlik baholash tarixi</div>
          <div class="card-header-flex">
            <div>
              <h2>Qo‘yilgan baholar tarixi (Kun bo‘yicha ixcham)</h2>
              <div class="form-hero-sub">Sana qatorini bossangiz, o‘sha kundagi baholar ro‘yxati ochiladi</div>
            </div>
            <div class="filter-bar">
              <input type="date" id="skillHistoryDateFilter" title="Sana bo‘yicha filter" />
              <button type="button" class="btn-outline-soft" id="resetSkillHistoryFilterBtn" style="padding:8px 12px;">Tozalash</button>
            </div>
          </div>
          <div id="dailySkillEvalsHistoryList" class="day-group-list"></div>
        </div>
      </div>

      <!-- 6. DARSLIKLAR -->
      <div id="lessonsTab" class="section" data-ny-theme="lessons">
        <div class="card">
          <div class="ny-section-ribbon">📚 Yangi Yil — Qishki darsliklar</div>
          <h2 data-i18n="addLessonTitle">Yangi darslik qo‘shish</h2>
          <form id="lessonForm" style="margin-top:14px;">
            <div class="grid-3">
              <div class="form-group"><label data-i18n="lblTitle">Nomi / Sarlavha</label><input type="text" id="lesTitle" placeholder="Unit 1 — Present Perfect" required /></div>
              <div class="form-group">
                <label data-i18n="lblLevel">Daraja</label>
                <select id="lesLevel">
                  <option value="ALL" selected>ALL</option>
                  <option value="Starter">Starter</option>
                  <option value="Beginner">Beginner</option>
                  <option value="Elementary (A1)">Elementary (A1)</option>
                  <option value="Pre-Intermediate">Pre-Intermediate</option>
                  <option value="Intermediate (A2)">Intermediate (A2)</option>
                  <option value="CEFR">CEFR</option>
                  <option value="Prime">Prime</option>
                </select>
              </div>
              <div class="form-group"><label data-i18n="lblUrl">Havola (URL)</label><input type="url" id="lesUrl" placeholder="https://..." /></div>
            </div>
            <div class="form-group"><label data-i18n="lblDesc">Izoh</label><input type="text" id="lesDesc" placeholder="Darslik haqida qisqacha izoh..." /></div>

            <div class="form-group" style="margin-bottom:0;">
              <label data-i18n="lblFile">Darslik fayli (PDF, DOC, rasm yoki audio)</label>
              <div class="bottom-form-row">
                <div class="upload-drop-box">
                  <span class="upload-cloud-ico" id="lesCloudIco">☁️</span>
                  <span class="upload-file-badge" id="lesFileBadge">📄</span>
                  <div style="min-width:0; flex:1;">
                    <div id="lesFileName" style="font-size:12.5px; font-weight:700; color:var(--heading); white-space:nowrap; overflow:hidden; text-overflow:ellipsis;">Fayl yuklash yoki tanlash</div>
                    <div style="font-size:11px; color:var(--muted);">PDF, DOCX, PPTX, JPG, PNG</div>
                  </div>
                  <input type="file" id="lesFile" />
                </div>

                <button type="submit" class="btn-save-gradient">
                  <span>➤</span>
                  <span data-i18n="btnSave">Saqlash</span>
                </button>
              </div>
            </div>
          </form>
        </div>

        <div class="card">
          <div class="ny-section-ribbon">📂 Materiallar arxivi</div>
          <div class="card-header-flex">
            <h2 data-i18n="lessonsHistoryTitle">Yuklangan darsliklar tarixi</h2>
            <button type="button" class="btn-clear-hist" onclick="openClearModal('lessons')" data-i18n="btnClearHistory">Tarixni tozalash</button>
          </div>
          <table>
            <thead><tr><th>ID</th><th>Title</th><th>Level</th><th>File / URL</th><th>Action</th></tr></thead>
            <tbody id="lessonsAdminBody"></tbody>
          </table>
        </div>
      </div>

      <!-- 7. VAZIFALAR & BAHOLASH -->
      <div id="assignmentsTab" class="section" data-ny-theme="assignments">
        <div class="card">
          <div class="ny-section-ribbon">🎁 Yangi Yil — Topshiriqlar va sovg‘a ballar</div>
          <h2 data-i18n="addAssignmentTitle">Yangi uy vazifasi berish</h2>
          <form id="assignmentForm" style="margin-top:14px;">
            <div class="grid-3">
              <div class="form-group"><label data-i18n="lblTitle">Nomi / Sarlavha</label><input type="text" id="asTitle" required /></div>
              <div class="form-group">
                <label data-i18n="lblLevel">Daraja</label>
                <select id="asLevel">
                  <option value="ALL" selected>ALL</option>
                  <option value="Starter">Starter</option>
                  <option value="Beginner">Beginner</option>
                  <option value="Elementary (A1)">Elementary (A1)</option>
                  <option value="Pre-Intermediate">Pre-Intermediate</option>
                  <option value="Intermediate (A2)">Intermediate (A2)</option>
                  <option value="CEFR">CEFR</option>
                  <option value="Prime">Prime</option>
                </select>
              </div>
              <div class="form-group"><label data-i18n="lblDue">Muddat</label><input type="date" id="asDue" /></div>
            </div>
            <div class="form-group"><label data-i18n="lblDesc">Izoh</label><input type="text" id="asDesc" /></div>
            <div class="form-submit-row">
              <button type="submit" class="btn-save-gradient">
                <span>➤</span>
                <span data-i18n="btnSave">Saqlash</span>
              </button>
            </div>
          </form>
        </div>

        <div class="card">
          <div class="ny-section-ribbon">📌 Kunlik topshiriqlar tarixi</div>
          <div class="card-header-flex">
            <div>
              <h2 data-i18n="assignmentsHistoryTitle">Yuborilgan topshiriqlar tarixi (Kun bo‘yicha ixcham)</h2>
              <div class="form-hero-sub">Sana qatorini bossangiz, o‘sha kundagi topshiriqlar ochiladi</div>
            </div>
            <div class="filter-bar">
              <input type="date" id="assignHistoryDateFilter" title="Sana bo‘yicha filter" />
              <button type="button" class="btn-outline-soft" id="resetAssignHistoryFilterBtn" style="padding:8px 12px;">Tozalash</button>
              <button type="button" class="btn-clear-hist" onclick="openClearModal('assignments')" data-i18n="btnClearHistory">Tarixni tozalash</button>
            </div>
          </div>
          <div id="dailyAssignmentsHistoryList" class="day-group-list"></div>
        </div>

        <div class="card">
          <div class="ny-section-ribbon">✅ Kunlik javoblar va baholash</div>
          <div class="card-header-flex">
            <div>
              <h2 data-i18n="submissionsHistoryTitle">O‘quvchilar yuborgan javoblar tarixi & baholash (Kun bo‘yicha ixcham)</h2>
              <div class="form-hero-sub">Sana qatorini bossangiz, o‘sha kundagi javoblar va baholash maydonlari ochiladi</div>
            </div>
            <div class="filter-bar">
              <input type="date" id="subHistoryDateFilter" title="Sana bo‘yicha filter" />
              <button type="button" class="btn-outline-soft" id="resetSubHistoryFilterBtn" style="padding:8px 12px;">Tozalash</button>
              <button type="button" class="btn-clear-hist" onclick="openClearModal('submissions')" data-i18n="btnClearHistory">Tarixni tozalash</button>
            </div>
          </div>
          <div id="dailySubmissionsHistoryList" class="day-group-list"></div>
        </div>
      </div>

      <!-- 8. E'LONLAR & JADVAL -->
      <div id="extraTab" class="section" data-ny-theme="extra">
        <div class="grid-2">
          <div class="card">
            <div class="ny-section-ribbon">🔔 Yangi Yil — Bayram e’lonlari</div>
            <div class="card-header-flex">
              <h2 data-i18n="annTitle">E’lon joylash</h2>
              <button type="button" class="btn-clear-hist" onclick="openClearModal('announcements')" data-i18n="btnClearHistory">Tarixni tozalash</button>
            </div>
            <form id="announcementForm">
              <div class="form-group"><label data-i18n="lblTitle">Nomi / Sarlavha</label><input type="text" id="annTitle" required /></div>
              <div class="form-group">
                <label data-i18n="lblLevel">Daraja</label>
                <select id="annLevel">
                  <option value="ALL" selected>ALL</option>
                  <option value="Starter">Starter</option>
                  <option value="Beginner">Beginner</option>
                  <option value="Elementary (A1)">Elementary (A1)</option>
                  <option value="Pre-Intermediate">Pre-Intermediate</option>
                  <option value="Intermediate (A2)">Intermediate (A2)</option>
                  <option value="CEFR">CEFR</option>
                  <option value="Prime">Prime</option>
                </select>
              </div>
              <div class="form-group"><label data-i18n="lblMessage">Xabar matni</label><textarea id="annMsg" rows="3" required></textarea></div>
              <div class="form-submit-row">
                <button type="submit" class="btn-save-gradient">
                  <span>➤</span>
                  <span data-i18n="btnSave">Saqlash</span>
                </button>
              </div>
            </form>
            <table style="margin-top:16px;">
              <thead><tr><th>Announcement</th><th>Level</th><th>Action</th></tr></thead>
              <tbody id="announcementsAdminBody"></tbody>
            </table>
          </div>

          <div class="card">
            <div class="ny-section-ribbon">🗓️ Qishki dars jadvali</div>
            <div class="card-header-flex">
              <h2 data-i18n="scheduleTitle">Haftalik dars jadvali</h2>
              <button type="button" class="btn-clear-hist" onclick="openClearModal('schedules')" data-i18n="btnClearHistory">Tarixni tozalash</button>
            </div>
            <form id="scheduleForm">
              <div class="grid-2">
                <div class="form-group"><label data-i18n="lblGroup">Guruh kodi</label><input type="text" id="schGroup" list="groupCodesDatalist" placeholder="1001, 1002, 2001..." required /></div>
                <div class="form-group">
                  <label data-i18n="lblLevel">Daraja</label>
                  <select id="schLevel" class="academy-level-select" data-group-target="schGroup">
                    <option value="Starter" selected>Starter</option>
                    <option value="Beginner">Beginner</option>
                    <option value="Elementary (A1)">Elementary (A1)</option>
                    <option value="Pre-Intermediate">Pre-Intermediate</option>
                    <option value="Intermediate (A2)">Intermediate (A2)</option>
                    <option value="CEFR">CEFR</option>
                    <option value="Prime">Prime</option>
                  </select>
                </div>
                <div class="form-group"><label data-i18n="lblDay">Hafta kuni</label><input type="text" id="schDay" placeholder="Mon / Wed / Fri" required /></div>
                <div class="form-group"><label data-i18n="lblTime">Vaqt</label><input type="text" id="schTime" placeholder="14:00 - 15:30" required /></div>
              </div>
              <div class="form-group"><label data-i18n="lblRoom">Xona / Ustoz</label><input type="text" id="schRoom" required /></div>
              <div class="form-submit-row">
                <button type="submit" class="btn-save-gradient">
                  <span>➤</span>
                  <span data-i18n="btnSave">Saqlash</span>
                </button>
              </div>
            </form>
            <table style="margin-top:16px;">
              <thead><tr><th>Group</th><th>Day & Time</th><th>Room/Teacher</th><th>Action</th></tr></thead>
              <tbody id="schedulesAdminBody"></tbody>
            </table>
          </div>
        </div>

        <div class="card">
          <div class="ny-section-ribbon">🛡️ Kunlik audit jurnali</div>
          <div class="card-header-flex">
            <div>
              <h2 data-i18n="clearLogsTitle">Tarixni tozalash auditi (Kun bo‘yicha ixcham)</h2>
              <div class="form-hero-sub">Sana qatorini bossangiz, o‘sha kundagi tozalash yozuvlari ochiladi</div>
            </div>
            <div class="filter-bar">
              <input type="date" id="clearLogsDateFilter" title="Sana bo‘yicha filter" />
              <button type="button" class="btn-outline-soft" id="resetClearLogsFilterBtn" style="padding:8px 12px;">Tozalash</button>
              <button type="button" class="btn-clear-hist" onclick="openClearModal('clear_logs')" data-i18n="btnClearHistory">Tarixni tozalash</button>
            </div>
          </div>
          <div id="dailyClearLogsHistoryList" class="day-group-list"></div>
        </div>
      </div>

      <!-- 9. STATISTIKA -->
      <div id="analyticsTab" class="section" data-ny-theme="analytics">
        <div class="grid-2">
          <div class="card">
            <div class="ny-section-ribbon">✨ Yangi Yil — Oylik ko‘rsatkich</div>
            <div class="card-header-flex">
              <h2 data-i18n="monthlyStatsTitle">Oylik statistika</h2>
              <span class="badge-ok" data-i18n="monthlyBadge">Oylik</span>
            </div>
            <div style="height:280px;"><canvas id="monthlyChart"></canvas></div>
          </div>

          <div class="card">
            <div class="ny-section-ribbon">🎆 Yillik yakun yulduzi</div>
            <div class="card-header-flex">
              <h2 data-i18n="yearlyStatsTitle">Yillik statistika</h2>
              <span class="badge-low" data-i18n="yearlyBadge">Yillik</span>
            </div>

            <div class="flame-champion-box">
              <div class="admin-top-left">
                <img id="yearlyTopStudentPhoto" src="" alt="TOP-1 rasm" class="admin-top-photo" />
                <span id="yearlyTopStudentLetter" class="admin-top-letter">🔥</span>
                <div>
                  <div class="flame-label" data-i18n="flameTopLabel">🔥 Yilning TOP-1 o‘quvchisi</div>
                  <div class="flame-student-name" id="yearlyTopStudentName">🔥 -</div>
                </div>
              </div>
              <div class="flame-score-pill" id="yearlyTopStudentScore">0%</div>
            </div>

            <div style="height:210px;"><canvas id="yearlyChart"></canvas></div>
          </div>
        </div>

        <div class="grid-2" style="margin-top: 20px;">
          <div class="card">
            <div class="ny-section-ribbon">❄️ Darajalar taqsimoti</div>
            <h2 data-i18n="chartLevels">Darajalar bo‘yicha o‘quvchilar</h2>
            <div style="height:260px;"><canvas id="levelsChart"></canvas></div>
          </div>
          <div class="card">
            <div class="ny-section-ribbon">🎅 Top o‘quvchilar</div>
            <h2 data-i18n="chartTop">Top o‘quvchilar reytingi</h2>
            <div style="height:260px;"><canvas id="topStudentsChart"></canvas></div>
          </div>
        </div>

        <div class="card" style="margin-top: 20px;">
          <div class="ny-section-ribbon">👨‍🏫 Ustozlar samaradorlik grafigi</div>
          <h2>O‘qituvchilar reyting ballari (%)</h2>
          <div style="height:260px;"><canvas id="teachersScoreChart"></canvas></div>
        </div>
      </div>

      <!-- 10. OY YOPISH -->
      <div id="closeMonthTab" class="section" data-ny-theme="close-month">
        <div class="card">
          <div class="ny-section-ribbon">🎆 Yangi Yil — Oy va yil yakuni</div>
          <h2 data-i18n="closeMonthTitle">Oylik yakun (Закрытие месяца)</h2>
          <p style="font-size:13px; color:var(--muted); margin:6px 0 18px;" data-i18n="closeMonthDesc">
            Tanlangan oyni yopish: natijalarni arxivga saqlaydi, oylik to‘lovni balansdan yechadi (qarzdorlik yangilanadi), bilim ballari, davomat, darslik va vazifalarni yangi oyga yangilaydi.
          </p>

          <div class="grid-3" style="align-items:end; margin-bottom:16px;">
            <div class="form-group" style="margin-bottom:0;">
              <label for="closeMonthInput" data-i18n="lblCloseMonth">Yopiladigan oy (YYYY-MM)</label>
              <input type="month" id="closeMonthInput" />
            </div>

            <div class="form-group" style="margin-bottom:0;">
              <label style="display:flex; align-items:center; gap:8px; cursor:pointer; color:var(--heading); font-size:13px;">
                <input type="checkbox" id="optChargeFee" checked />
                <span data-i18n="optChargeFee">Oylik to‘lovni balansdan yechish</span>
              </label>
            </div>

            <div class="form-group" style="margin-bottom:0;">
              <label style="display:flex; align-items:center; gap:8px; cursor:pointer; color:var(--heading); font-size:13px;">
                <input type="checkbox" id="optResetSkills" checked />
                <span data-i18n="optResetSkills">Bilim ballarini 0 ga yangilash</span>
              </label>
            </div>
          </div>

          <div class="grid-3" style="align-items:center; margin-bottom:18px;">
            <div class="form-group" style="margin-bottom:0;">
              <label style="display:flex; align-items:center; gap:8px; cursor:pointer; color:var(--heading); font-size:13px;">
                <input type="checkbox" id="optClearAttendance" checked />
                <span data-i18n="optClearAttendance">Davomatni yangi oydan boshlash</span>
              </label>
            </div>

            <div class="form-group" style="margin-bottom:0;">
              <label style="display:flex; align-items:center; gap:8px; cursor:pointer; color:var(--heading); font-size:13px;">
                <input type="checkbox" id="optClearLessons" checked />
                <span data-i18n="optClearLessons">Darsliklarni tozalash</span>
              </label>
            </div>

            <div class="form-group" style="margin-bottom:0;">
              <label style="display:flex; align-items:center; gap:8px; cursor:pointer; color:var(--heading); font-size:13px;">
                <input type="checkbox" id="optClearAssignments" checked />
                <span data-i18n="optClearAssignments">Vazifa va javoblarni tozalash</span>
              </label>
            </div>
          </div>

          <div style="text-align:right; margin-bottom:16px;">
            <button type="button" class="btn-close-month" id="closeMonthBtn" data-i18n="btnCloseMonth">Oyni yopish</button>
          </div>

          <h3 style="font-size:16px; margin-top:12px; color:var(--heading);" data-i18n="closedMonthsArchive">Yopilgan oylar arxivi</h3>
          <table>
            <thead>
              <tr>
                <th>Oy</th><th>O‘quvchilar</th><th>O‘rtacha ball</th><th>Davomat</th><th>Jami qarzdorlik</th><th>Yopilgan vaqt</th><th>Amal</th>
              </tr>
            </thead>
            <tbody id="monthlyClosingsBody"></tbody>
          </table>
        </div>

        <div class="card">
          <div class="ny-section-ribbon">📊 O‘quvchilar oylik hisoboti</div>
          <div class="card-header-flex">
            <h2 data-i18n="perStudentMonthReportTitle">Har bir o‘quvchi bo‘yicha oylik hisobot (Davomat, Vazifa, Pul)</h2>
            <div class="filter-bar">
              <select id="reportMonthFilter">
                <option value="">Barcha yopilgan oylar</option>
              </select>
              <select id="reportStudentFilter">
                <option value="">Barcha o‘quvchilar</option>
              </select>
            </div>
          </div>
          <table>
            <thead>
              <tr>
                <th>Oy</th>
                <th>O‘quvchi</th>
                <th>Davomat (o‘tgan oy)</th>
                <th>Uyga vazifa hisoboti</th>
                <th>Pul / Balans hisoboti</th>
                <th>Umumiy ball</th>
              </tr>
            </thead>
            <tbody id="studentMonthReportBody"></tbody>
          </table>
        </div>
      </div>

      <!-- 11. SOZLAMALAR -->
      <div id="settingsTab" class="section" data-ny-theme="settings">
        <div class="card">
          <div class="ny-section-ribbon">⚙️ Tizim sozlamalari</div>
          <h2>Panel sozlamalari</h2>
          <div class="form-hero-sub">Fon rasmi, til, mavzu va aloqa sozlamalari</div>

          <div class="settings-grid">
            <div class="settings-box">
              <div>
                <div class="settings-box-title">🖼️ Fon rasmi</div>
                <div class="settings-box-desc">Bitta doimiy fon rasmi o‘rnatilgan: <b>1/1</b></div>
              </div>
              <span class="badge-ok">Faol (1/1)</span>
            </div>

            <div class="settings-box">
              <div>
                <div class="settings-box-title">🌐 Til tanlash (UZ / EN / RU)</div>
                <div class="settings-box-desc">Interfeys tilini o‘zgartiring</div>
              </div>
              <select id="langSelect" style="width:100%;">
                <option value="uz">🇺🇿 O‘zbekcha (UZ)</option>
                <option value="en">🇬🇧 English (EN)</option>
                <option value="ru">🇷🇺 Русский (RU)</option>
              </select>
            </div>

            <div class="settings-box">
              <div>
                <div class="settings-box-title">🌓 Mavzu (Dark / Light)</div>
                <div class="settings-box-desc">Kunduzgi yoki tungi rejimni tanlang</div>
              </div>
              <button type="button" class="btn-success" id="themeToggleBtn">Dark / Light rejimni almashtirish</button>
            </div>

            <div class="settings-box">
              <div>
                <div class="settings-box-title">✈️ Telegram Yordam Markazi</div>
                <div class="settings-box-desc">Yordam markazi: <b>@empoweracademy_support</b></div>
              </div>
              <a href="https://t.me/empoweracademy_support" target="_blank" rel="noopener noreferrer" class="btn-primary" style="text-decoration:none; text-align:center;">
                @empoweracademy_support ga o‘tish
              </a>
            </div>
          </div>
        </div>
      </div>

    </div>
  </div>

  <!-- Guruh kodlari uchun datalist -->
  <datalist id="groupCodesDatalist">
    <option value="1001">Starter (1001)</option>
    <option value="1002">Beginner (1002)</option>
    <option value="2001">Elementary (A1) (2001)</option>
    <option value="4001">Pre-Intermediate (4001)</option>
    <option value="2002">Intermediate (A2) (2002)</option>
    <option value="7001">CEFR (7001)</option>
    <option value="1001, 1002">Prime (1001, 1002)</option>
  </datalist>

  <!-- Tahrirlash modali -->
  <div id="editModal" class="modal-backdrop">
    <div class="modal-box">
      <h2 style="margin-bottom:16px;" data-i18n="editModalTitle">O‘quvchi ma’lumotlarini tahrirlash</h2>
      <form id="editStudentForm">
        <input type="hidden" id="editId" />
        <div class="form-group"><label data-i18n="lblFullName">Ism Familiya</label><input type="text" id="editName" required /></div>
        <div class="form-group">
          <label data-i18n="lblLevel">Daraja</label>
          <select id="editLevel" class="academy-level-select" data-group-target="editGroup">
            <option value="Starter">Starter</option>
            <option value="Beginner">Beginner</option>
            <option value="Elementary (A1)">Elementary (A1)</option>
            <option value="Pre-Intermediate">Pre-Intermediate</option>
            <option value="Intermediate (A2)">Intermediate (A2)</option>
            <option value="CEFR">CEFR</option>
            <option value="Prime">Prime</option>
          </select>
        </div>
        <div class="form-group"><label data-i18n="lblGroup">Guruh kodi</label><input type="text" id="editGroup" list="groupCodesDatalist" required /></div>
        <div class="form-group"><label data-i18n="lblFee">Oylik to‘lov (so‘m)</label><input type="number" id="editFee" required /></div>
        <div class="form-group"><label>Balans (so‘m)</label><input type="number" id="editBalance" required /></div>
        <div class="form-group">
          <label data-i18n="lblPhoto">Yangi rasm (ixtiyoriy)</label>
          <div class="upload-drop-box">
            <span class="upload-cloud-ico" id="editCloudIco">☁️</span>
            <img id="editPhotoPreview" alt="Rasm ko‘rinishi" class="photo-preview-img" />
            <div style="min-width:0; flex:1;">
              <div id="editPhotoName" style="font-size:12.5px; font-weight:700; color:var(--heading); white-space:nowrap; overflow:hidden; text-overflow:ellipsis;">Yangi rasm yuklash yoki tanlash</div>
              <div style="font-size:11px; color:var(--muted);">JPG, PNG • Maks. 2MB</div>
            </div>
            <input type="file" id="editPhoto" accept="image/*" />
          </div>
        </div>
        <div class="form-group"><label data-i18n="lblNewPass">Yangi parol (ixtiyoriy)</label><input type="text" id="editNewPass" /></div>
        <div class="modal-actions">
          <button type="button" class="btn-cancel" id="closeEditModalBtn" data-i18n="btnCancel">Bekor qilish</button>
          <button type="submit" class="btn-primary" data-i18n="btnSave">Saqlash</button>
        </div>
      </form>
    </div>
  </div>

  <!-- Parol bilan tasdiqlash modali -->
  <div id="clearHistoryModal" class="modal-backdrop">
    <div class="modal-box">
      <h2 id="authModalTitle" style="margin-bottom:10px; color:#dc2626;" data-i18n="clearModalTitle">Tarixni tozalash (Parol talab qilinadi)</h2>
      <p id="authModalDesc" style="font-size:13px; color:var(--muted); margin-bottom:14px;" data-i18n="clearModalDesc">
        Ushbu bo‘lim tarixini tozalash uchun parolni kiriting:
      </p>
      <form id="clearHistoryForm">
        <input type="hidden" id="clearSectionKey" />
        <div class="form-group">
          <label data-i18n="lblAdminPassword">Parol</label>
          <input type="password" id="clearAdminPass" placeholder="••••••••" required />
        </div>
        <div class="modal-actions">
          <button type="button" class="btn-cancel" id="closeClearModalBtn" data-i18n="btnCancel">Bekor qilish</button>
          <button type="submit" id="authModalSubmitBtn" class="btn-clear-hist" data-i18n="btnConfirmClear">Tasdiqlash va tozalash</button>
        </div>
      </form>
    </div>
  </div>

  <div id="toast" class="toast"></div>

  <script>
    const LEVEL_GROUP_MAP = {
      'Starter': '1001',
      'Beginner': '1002',
      'Elementary (A1)': '2001',
      'Pre-Intermediate': '4001',
      'Intermediate (A2)': '2002',
      'CEFR': '7001',
      'Prime': '1001, 1002'
    };

    function getDefaultGroupForLevel(level) {
      return LEVEL_GROUP_MAP[level] || '1001';
    }

    function normalizeMoneyValue(rawVal) {
      const n = Number(rawVal);
      if (!Number.isFinite(n)) return 0;
      const absN = Math.abs(n);
      if (absN > 0 && absN < 1000) {
        return Math.round(n * 1000);
      }
      return Math.round(n);
    }

    function formatUzs(rawVal) {
      return `${normalizeMoneyValue(rawVal).toLocaleString('en-US').replace(/,/g, ' ')} so‘m`;
    }

    document.querySelectorAll('.academy-level-select').forEach(sel => {
      sel.addEventListener('change', () => {
        const targetId = sel.getAttribute('data-group-target');
        const targetInp = targetId ? document.getElementById(targetId) : null;
        if (targetInp) {
          targetInp.value = getDefaultGroupForLevel(sel.value);
        }
      });
    });

    const isMobilePerf = window.matchMedia('(max-width: 768px)').matches;
    const dprCap = Math.min(window.devicePixelRatio || 1, isMobilePerf ? 1.25 : 2);

    if (!isMobilePerf) {
      document.querySelectorAll('.card').forEach(card => {
        const s1 = document.createElement('span');
        s1.className = 'ny-sparkle';
        s1.textContent = '✦';
        s1.style.top = '12px';
        s1.style.right = '16px';
        card.appendChild(s1);

        const s2 = document.createElement('span');
        s2.className = 'ny-sparkle';
        s2.textContent = '❄';
        s2.style.bottom = '12px';
        s2.style.right = '22px';
        s2.style.animationDelay = '1.3s';
        card.appendChild(s2);
      });
    }

    (function initFireworks() {
      const canvas = document.getElementById('fireworksCanvas');
      if (!canvas) return;
      const ctx = canvas.getContext('2d');
      let W = window.innerWidth;
      let H = window.innerHeight;

      function resizeCanvas() {
        W = window.innerWidth;
        H = window.innerHeight;
        canvas.width = Math.floor(W * dprCap);
        canvas.height = Math.floor(H * dprCap);
        ctx.setTransform(dprCap, 0, 0, dprCap, 0, 0);
      }
      resizeCanvas();
      window.addEventListener('resize', resizeCanvas);

      const colors = ['#ff3b3b', '#ffd700', '#22c55e', '#38bdf8', '#f472b6', '#a855f7', '#fb923c'];
      const rockets = [];
      const particles = [];
      const maxParticles = isMobilePerf ? 80 : 320;
      const launchInterval = isMobilePerf ? 2400 : 1050;

      function launchRocket() {
        if (particles.length > maxParticles) return;
        rockets.push({
          x: W * (0.12 + Math.random() * 0.76),
          y: H + 10,
          vx: (Math.random() - 0.5) * 2.0,
          vy: -(6.8 + Math.random() * 4.2),
          targetY: H * (0.14 + Math.random() * 0.36),
          color: colors[Math.floor(Math.random() * colors.length)]
        });
      }

      function explode(x, y, color) {
        const count = isMobilePerf ? 18 : 40;
        for (let i = 0; i < count; i++) {
          if (particles.length >= maxParticles) break;
          const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.2;
          const speed = 1.4 + Math.random() * (isMobilePerf ? 3.0 : 4.2);
          particles.push({
            x,
            y,
            vx: Math.cos(angle) * speed,
            vy: Math.sin(angle) * speed,
            alpha: 1,
            decay: 0.015 + Math.random() * 0.012,
            color: Math.random() > 0.25 ? color : '#ffd700',
            size: 1.8 + Math.random() * 1.7
          });
        }
      }

      let lastLaunch = 0;
      let paused = false;
      document.addEventListener('visibilitychange', () => {
        paused = document.hidden;
      });

      function animate(ts) {
        if (!paused) {
          ctx.clearRect(0, 0, W, H);

          if (ts - lastLaunch > launchInterval) {
            launchRocket();
            if (!isMobilePerf && Math.random() > 0.55) launchRocket();
            lastLaunch = ts;
          }

          for (let i = rockets.length - 1; i >= 0; i--) {
            const r = rockets[i];
            r.x += r.vx;
            r.y += r.vy;
            r.vy += 0.06;

            ctx.beginPath();
            ctx.arc(r.x, r.y, 2.4, 0, Math.PI * 2);
            ctx.fillStyle = r.color;
            ctx.fill();

            if (r.y <= r.targetY || r.vy >= 0) {
              explode(r.x, r.y, r.color);
              rockets.splice(i, 1);
            }
          }

          for (let i = particles.length - 1; i >= 0; i--) {
            const p = particles[i];
            p.x += p.vx;
            p.y += p.vy;
            p.vy += 0.04;
            p.vx *= 0.985;
            p.vy *= 0.985;
            p.alpha -= p.decay;

            if (p.alpha <= 0) {
              particles.splice(i, 1);
              continue;
            }

            ctx.globalAlpha = p.alpha;
            ctx.beginPath();
            ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
            ctx.fillStyle = p.color;
            ctx.fill();
          }
          ctx.globalAlpha = 1;
        }

        requestAnimationFrame(animate);
      }

      launchRocket();
      requestAnimationFrame(animate);
    })();

    (function initSingleWallpaperFallback() {
      const slide = document.getElementById('wallpaperSlide');
      if (!slide) return;
      const fallbackSvg = 'data:image/svg+xml;utf8,' + encodeURIComponent(`
        <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1920 1080">
          <defs>
            <linearGradient id="g1" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stop-color="#0b1636"/>
              <stop offset="55%" stop-color="#1e3a8a"/>
              <stop offset="100%" stop-color="#064e3b"/>
            </linearGradient>
          </defs>
          <rect width="1920" height="1080" fill="url(#g1)"/>
          <polygon points="240,1080 420,560 600,1080" fill="#065f46"/>
          <polygon points="520,1080 740,460 960,1080" fill="#047857"/>
          <polygon points="1220,1080 1480,420 1740,1080" fill="#065f46"/>
          <rect y="940" width="1920" height="140" fill="#e2e8f0" opacity="0.22"/>
        </svg>
      `);
      const probe = new Image();
      probe.onerror = () => {
        slide.style.backgroundImage = `url("${fallbackSvg}")`;
      };
      probe.src = '/1695368627_1-2.jpg';
    })();

    (function initContinuousSnow() {
      const canvas = document.getElementById('snowCanvas');
      if (!canvas) return;
      const ctx = canvas.getContext('2d');
      let width = window.innerWidth;
      let height = window.innerHeight;

      function resizeSnow() {
        width = window.innerWidth;
        height = window.innerHeight;
        canvas.width = Math.floor(width * dprCap);
        canvas.height = Math.floor(height * dprCap);
        ctx.setTransform(dprCap, 0, 0, dprCap, 0, 0);
      }
      resizeSnow();
      window.addEventListener('resize', resizeSnow);

      const count = isMobilePerf
        ? 18
        : Math.min(68, Math.max(34, Math.floor((width * height) / 25000)));

      const flakes = Array.from({ length: count }, () => ({
        x: Math.random() * width,
        y: Math.random() * height,
        size: isMobilePerf ? (3.5 + Math.random() * 4.5) : (5 + Math.random() * 8),
        vy: 0.6 + Math.random() * 1.1,
        vx: -0.3 + Math.random() * 0.6,
        swing: Math.random() * Math.PI * 2,
        swingSpeed: 0.012 + Math.random() * 0.016,
        rot: Math.random() * Math.PI * 2,
        rotSpeed: (-0.01 + Math.random() * 0.02),
        alpha: 0.65 + Math.random() * 0.3
      }));

      function drawSimpleFlake(f) {
        ctx.beginPath();
        ctx.arc(f.x, f.y, f.size * 0.45, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(255, 255, 255, ${f.alpha})`;
        ctx.fill();
      }

      function drawCrystalFlake(f) {
        ctx.save();
        ctx.translate(f.x, f.y);
        ctx.rotate(f.rot);

        const strokeColor = `rgba(255, 255, 255, ${f.alpha})`;
        ctx.strokeStyle = strokeColor;
        ctx.lineWidth = Math.max(1.1, f.size * 0.11);
        ctx.lineCap = 'round';

        const r = f.size;
        const branchPos = r * 0.58;
        const branchLen = r * 0.32;

        for (let i = 0; i < 6; i++) {
          ctx.save();
          ctx.rotate((i * Math.PI) / 3);
          ctx.beginPath();
          ctx.moveTo(0, 0);
          ctx.lineTo(0, -r);
          ctx.moveTo(0, -branchPos);
          ctx.lineTo(-branchLen, -branchPos - branchLen * 0.85);
          ctx.moveTo(0, -branchPos);
          ctx.lineTo(branchLen, -branchPos - branchLen * 0.85);
          ctx.stroke();
          ctx.restore();
        }
        ctx.restore();
      }

      function drawSnow() {
        if (!document.hidden) {
          ctx.clearRect(0, 0, width, height);
          for (const f of flakes) {
            f.swing += f.swingSpeed;
            f.rot += f.rotSpeed;
            f.x += f.vx + Math.sin(f.swing) * 0.3;
            f.y += f.vy;

            if (f.y > height + 20) {
              f.y = -20;
              f.x = Math.random() * width;
            }
            if (f.x > width + 20) f.x = -20;
            if (f.x < -20) f.x = width + 20;

            if (isMobilePerf) drawSimpleFlake(f);
            else drawCrystalFlake(f);
          }
        }
        requestAnimationFrame(drawSnow);
      }
      drawSnow();
    })();

    const token = localStorage.getItem('token');
    if (!token || localStorage.getItem('role') !== 'admin') {
      window.location.href = '/index.html';
    }

    if (localStorage.getItem('theme') === 'dark') {
      document.body.classList.add('dark');
    }
    document.getElementById('themeToggleBtn').addEventListener('click', () => {
      document.body.classList.toggle('dark');
      localStorage.setItem('theme', document.body.classList.contains('dark') ? 'dark' : 'light');
    });

    function escapeHtml(str) {
      return String(str ?? '')
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#39;');
    }

    function escapeJsStr(str) {
      return String(str ?? '')
        .replace(/\\/g, '\\\\')
        .replace(/'/g, "\\'")
        .replace(/"/g, '\\"')
        .replace(/\n/g, '\\n')
        .replace(/\r/g, '\\r');
    }

    const failedPhotoUrls = new Set();

    function safeAvatarUrl(rawUrl) {
      if (!rawUrl || typeof rawUrl !== 'string') return '/logo.jpg';
      const trimmed = rawUrl.trim();
      if (!trimmed) return '/logo.jpg';
      if (failedPhotoUrls.has(trimmed)) return '/logo.jpg';
      if (trimmed.startsWith('data:image') || trimmed.startsWith('http://') || trimmed.startsWith('https://') || trimmed.startsWith('/')) {
        return trimmed;
      }
      return `data:image/jpeg;base64,${trimmed}`;
    }

    function onAvatarImgError(imgEl, originalSrc) {
      if (originalSrc) {
        failedPhotoUrls.add(String(originalSrc).trim());
      }
      if (!imgEl || imgEl.dataset.logoApplied) return;
      imgEl.dataset.logoApplied = '1';
      imgEl.src = '/logo.jpg';
    }

    function renderAvatarImg(rawUrl, altText, className) {
      const safeSrc = safeAvatarUrl(rawUrl);
      const rawAttr = escapeHtml(escapeJsStr(rawUrl || ''));
      return `<img src="${escapeHtml(safeSrc)}" alt="${escapeHtml(altText || '')}" class="${escapeHtml(className)}" onerror="onAvatarImgError(this, '${rawAttr}')" />`;
    }

    let pendingCloseMonthData = null;
    let clearLogsCache = [];
    let studentsCache = [];
    let teachersCache = [];
    let teacherSchedulesCache = [];
    let txCache = [];
    let attCache = [];
    let skillEvalsCache = [];
    let assignmentsListCache = [];
    let submissionsListCache = [];
    let monthlyClosingsCache = [];
    let studentReportsCache = [];
    let yearlyLeadersCache = [];
    let levelsChartInstance = null;
    let topStudentsChartInstance = null;
    let monthlyChartInstance = null;
    let yearlyChartInstance = null;
    let teachersScoreChartInstance = null;

    const expandedGroupsBySection = {
      attendance: new Set(),
      transactions: new Set(),
      skillEvals: new Set(),
      assignments: new Set(),
      submissions: new Set(),
      clearLogs: new Set()
    };

    const REFRESH_INTERVALS = [15, 20, 30, 40, 50, 60, 120, 240];
    const savedInterval = Number(localStorage.getItem('adminRefreshInterval'));
    let currentRefreshSec = REFRESH_INTERVALS.includes(savedInterval) ? savedInterval : 20;
    let remainingRefreshSec = currentRefreshSec;
    let isAutoRefreshing = false;

    function syncRefreshUi() {
      const btn = document.getElementById('cycleRefreshBtn');
      const badge = document.getElementById('refreshCountdownBadge');
      if (btn) btn.textContent = `⏱️ Auto: ${currentRefreshSec}s`;
      if (badge) badge.textContent = `⏳ ${remainingRefreshSec}s • Auto: ${currentRefreshSec}s`;
    }

    function cycleRefreshInterval() {
      const idx = REFRESH_INTERVALS.indexOf(currentRefreshSec);
      const nextIdx = (idx + 1) % REFRESH_INTERVALS.length;
      currentRefreshSec = REFRESH_INTERVALS[nextIdx];
      remainingRefreshSec = currentRefreshSec;
      localStorage.setItem('adminRefreshInterval', String(currentRefreshSec));
      syncRefreshUi();
      showToast(`Avto-yangilanish: ${currentRefreshSec} soniya`);
    }

    document.getElementById('cycleRefreshBtn')?.addEventListener('click', cycleRefreshInterval);
    syncRefreshUi();

    setInterval(async () => {
      if (document.hidden || isAutoRefreshing) return;

      const activeModal = document.querySelector('.modal-backdrop.open');
      const activeTag = document.activeElement ? document.activeElement.tagName : '';
      if (activeModal || activeTag === 'INPUT' || activeTag === 'TEXTAREA') {
        return;
      }

      remainingRefreshSec -= 1;
      if (remainingRefreshSec <= 0) {
        remainingRefreshSec = currentRefreshSec;
        isAutoRefreshing = true;
        try {
          await loadAllAdminData();
        } finally {
          isAutoRefreshing = false;
        }
      }
      syncRefreshUi();
    }, 1000);

    const i18n = {
      uz: {
        logout: 'Chiqish', kpiTotalStudents: 'JAMI O‘QUVCHILAR', kpiActiveBase: '▲ Faol o‘quvchilar bazasi',
        kpiTotalIncome: 'JAMI KASSA KIRIM', kpiPaidNote: '▲ Hisobga tushgan to‘lovlar', kpiAvgScore: 'MARKAZ O‘RTACHA BALLI',
        kpiSkillsNote: '▲ Barcha fanlar kesimida', kpiLowBalance: 'BALANSI KAM O‘QUVCHILAR', kpiLowNote: '▲ To‘lov eslatmasi kerak',
        tabStudents: 'O‘quvchilar', tabTeachers: 'O‘qituvchilar', tabFinance: 'Balans & Buxgalteriya',
        tabAttendance: 'Davomat', tabSkills: 'Bilim & Reyting',
        tabLessons: 'Darsliklar', tabAssignments: 'Vazifalar & Baholash', tabExtra: 'E’lonlar & Jadval', tabAnalytics: 'Statistika',
        tabCloseMonth: 'Oy yopish',
        addStudentTitle: 'Yangi o‘quvchini ro‘yxatdan o‘tkazish', addTeacherTitle: 'Yangi o‘qituvchi qo‘shish',
        btnAddTeacher: '+ O‘qituvchini qo‘shish', allTeachersTitle: 'Barcha o‘qituvchilar ro‘yxati va ballari',
        lblFullName: 'Ism Familiya', lblUsername: 'Login',
        lblPassword: 'Parol', lblPhone: 'Telefon nomer', lblTeacherPhoto: 'O‘qituvchi rasmi',
        lblLevel: 'Daraja', lblGroup: 'Guruh kodi', lblFee: 'Oylik to‘lov (so‘m)',
        lblPhoto: 'O‘quvchi rasmi (Profil uchun)',
        btnAddStudent: 'Saqlash', allStudentsTitle: 'Barcha o‘quvchilar ro‘yxati',
        btnExcel: 'Excel (.xls) yuklash', btnClearHistory: 'Tarixni tozalash', balanceFormTitle: 'Balansni to‘ldirish yoki yechish',
        lblSelectStudent: 'O‘quvchini tanlang', lblTxType: 'Amal turi', lblAmount: 'Summa (so‘m)', lblDesc: 'Izoh',
        btnSave: 'Saqlash', txHistoryTitle: 'Oxirgi buxgalteriya operatsiyalari (Kun bo‘yicha ixcham)', bulkAttTitle: 'Birvarakayiga davomat olish',
        lblDate: 'Sana', btnSaveBulk: 'Sinf davomatini saqlash', singleAttTitle: 'Bitta o‘quvchiga davomat',
        lblStatus: 'Holati', attHistoryTitle: 'Oxirgi davomat yozuvlari', skillsFormTitle: 'Bilim ballarini yangilash (0 - 100)',
        lblSelectedPreview: 'TANLANGAN O‘QUVCHI KO‘RSATKICHI', rankingTableTitle: 'O‘quvchilar bilim reytingi va o‘rtacha ballar jadvali',
        addLessonTitle: 'Yangi darslik qo‘shish', lblTitle: 'Nomi / Sarlavha', lblFile: 'Darslik fayli (PDF, DOC, rasm yoki audio)', lblUrl: 'Havola (URL)',
        lessonsHistoryTitle: 'Yuklangan darsliklar tarixi', addAssignmentTitle: 'Yangi uy vazifasi berish', lblDue: 'Muddat',
        assignmentsHistoryTitle: 'Yuborilgan topshiriqlar tarixi (Kun bo‘yicha ixcham)', submissionsHistoryTitle: 'O‘quvchilar yuborgan javoblar tarixi & baholash (Kun bo‘yicha ixcham)',
        annTitle: 'E’lon joylash', lblMessage: 'Xabar matni', scheduleTitle: 'Haftalik dars jadvali', lblDay: 'Hafta kuni',
        lblTime: 'Vaqt', lblRoom: 'Xona / Ustoz', clearLogsTitle: 'Tarixni tozalash auditi (Kun bo‘yicha ixcham)',
        monthlyStatsTitle: 'Oylik statistika', monthlyBadge: 'Oylik', yearlyStatsTitle: 'Yillik statistika', yearlyBadge: 'Yillik',
        flameTopLabel: '🔥 Yilning TOP-1 o‘quvchisi', chartLevels: 'Darajalar bo‘yicha o‘quvchilar', chartTop: 'Top o‘quvchilar reytingi',
        closeMonthTitle: 'Oylik yakun (Закрытие месяца)',
        closeMonthDesc: 'Tanlangan oyni yopish: natijalarni arxivga saqlaydi, oylik to‘lovni balansdan yechadi (qarzdorlik yangilanadi), bilim ballari, davomat, darslik va vazifalarni yangi oyga yangilaydi.',
        lblCloseMonth: 'Yopiladigan oy (YYYY-MM)', optChargeFee: 'Oylik to‘lovni balansdan yechish',
        optResetSkills: 'Bilim ballarini 0 ga yangilash', optClearAttendance: 'Davomatni yangi oydan boshlash',
        optClearLessons: 'Darsliklarni tozalash', optClearAssignments: 'Vazifa va javoblarni tozalash',
        btnCloseMonth: 'Oyni yopish', closedMonthsArchive: 'Yopilgan oylar arxivi',
        perStudentMonthReportTitle: 'Har bir o‘quvchi bo‘yicha oylik hisobot (Davomat, Vazifa, Pul)',
        editModalTitle: 'O‘quvchi ma’lumotlarini tahrirlash', lblNewPass: 'Yangi parol (ixtiyoriy)',
        btnCancel: 'Bekor qilish', clearModalTitle: 'Tarixni tozalash (Parol talab qilinadi)',
        clearModalDesc: 'Ushbu bo‘lim tarixini tozalash uchun parolni kiriting:',
        lblAdminPassword: 'Parol', btnConfirmClear: 'Tasdiqlash va tozalash',
        noClosedMonthsLabel: 'Yopilgan oylar yo‘q'
      },
      en: {
        logout: 'Logout', kpiTotalStudents: 'TOTAL STUDENTS', kpiActiveBase: '▲ Active student database',
        kpiTotalIncome: 'TOTAL CASH INFLOW', kpiPaidNote: '▲ Received payments', kpiAvgScore: 'CENTER AVERAGE SCORE',
        kpiSkillsNote: '▲ Across all 6 skills', kpiLowBalance: 'LOW BALANCE STUDENTS', kpiLowNote: '▲ Payment reminder needed',
        tabStudents: 'Students', tabTeachers: 'Teachers', tabFinance: 'Balance & Finance',
        tabAttendance: 'Attendance', tabSkills: 'Skills & Ranking',
        tabLessons: 'Lessons', tabAssignments: 'Assignments & Grading', tabExtra: 'Announcements & Schedule', tabAnalytics: 'Statistics',
        tabCloseMonth: 'Close Month',
        addStudentTitle: 'Register New Student', addTeacherTitle: 'Add New Teacher',
        btnAddTeacher: '+ Add Teacher', allTeachersTitle: 'All Teachers List & Scores',
        lblFullName: 'Full Name', lblUsername: 'Username',
        lblPassword: 'Password', lblPhone: 'Phone Number', lblTeacherPhoto: 'Teacher Photo',
        lblLevel: 'Level', lblGroup: 'Group Code', lblFee: 'Monthly Fee (UZS)',
        lblPhoto: 'Student Photo (For Profile)',
        btnAddStudent: 'Save', allStudentsTitle: 'All Students List',
        btnExcel: 'Export Excel (.xls)', btnClearHistory: 'Clear History', balanceFormTitle: 'Deposit or Charge Balance',
        lblSelectStudent: 'Select Student', lblTxType: 'Action Type', lblAmount: 'Amount (UZS)', lblDesc: 'Note',
        btnSave: 'Save', txHistoryTitle: 'Recent Finance Transactions (By Date)', bulkAttTitle: 'Class Attendance',
        lblDate: 'Date', btnSaveBulk: 'Save Class Attendance', singleAttTitle: 'Single Student Attendance',
        lblStatus: 'Status', attHistoryTitle: 'Recent Attendance History', skillsFormTitle: 'Update Skill Scores (0 - 100)',
        lblSelectedPreview: 'SELECTED STUDENT PREVIEW', rankingTableTitle: 'Student Skill Ranking & Average Table',
        addLessonTitle: 'Add New Lesson', lblTitle: 'Title', lblFile: 'Upload File', lblUrl: 'Link (URL)',
        lessonsHistoryTitle: 'Uploaded Lessons History', addAssignmentTitle: 'Create New Assignment', lblDue: 'Due Date',
        assignmentsHistoryTitle: 'Sent Assignments History (By Date)', submissionsHistoryTitle: 'Student Submissions History & Grading (By Date)',
        annTitle: 'Post Announcement', lblMessage: 'Message', scheduleTitle: 'Weekly Class Schedule', lblDay: 'Days',
        lblTime: 'Time', lblRoom: 'Room / Teacher', clearLogsTitle: 'History Clear Audit Log (By Date)',
        monthlyStatsTitle: 'Monthly Statistics', monthlyBadge: 'Monthly', yearlyStatsTitle: 'Yearly Statistics', yearlyBadge: 'Yearly',
        flameTopLabel: '🔥 TOP-1 Student of the Year', chartLevels: 'Students by Level', chartTop: 'Top Students Ranking',
        closeMonthTitle: 'Monthly Closing (Закрытие месяца)',
        closeMonthDesc: 'Close selected month: archives results, deducts monthly fee, resets skills, attendance, lessons and assignments for the new month.',
        lblCloseMonth: 'Month to close (YYYY-MM)', optChargeFee: 'Deduct monthly fee from balance',
        optResetSkills: 'Reset skill scores to 0', optClearAttendance: 'Start attendance fresh for new month',
        optClearLessons: 'Clear lessons', optClearAssignments: 'Clear assignments & submissions',
        btnCloseMonth: 'Close Month', closedMonthsArchive: 'Closed Months Archive',
        perStudentMonthReportTitle: 'Per-Student Monthly Report (Attendance, Homework, Finance)',
        editModalTitle: 'Edit Student Info', lblNewPass: 'New Password (optional)',
        btnCancel: 'Cancel', clearModalTitle: 'Clear History (Password Required)',
        clearModalDesc: 'Enter password to confirm clearing this section history:',
        lblAdminPassword: 'Password', btnConfirmClear: 'Confirm & Clear',
        noClosedMonthsLabel: 'No closed months yet'
      },
      ru: {
        logout: 'Выйти', kpiTotalStudents: 'ВСЕГО УЧЕНИКОВ', kpiActiveBase: '▲ Активная база учеников',
        kpiTotalIncome: 'ОБЩИЙ ПРИХОД КАССЫ', kpiPaidNote: '▲ Поступившие оплаты', kpiAvgScore: 'СРЕДНИЙ БАЛЛ ЦЕНТРА',
        kpiSkillsNote: '▲ По всем 6 навыкам', kpiLowBalance: 'УЧЕНИКИ С НИЗКИМ БАЛАНСОМ', kpiLowNote: '▲ Требуется напоминание',
        tabStudents: 'Ученики', tabTeachers: 'Учителя', tabFinance: 'Баланс и Бухгалтерия',
        tabAttendance: 'Посещаемость', tabSkills: 'Знания и Рейтинг',
        tabLessons: 'Уроки', tabAssignments: 'Задания и Оценки', tabExtra: 'Объявления и Расписание', tabAnalytics: 'Статистика',
        tabCloseMonth: 'Закрытие месяца',
        addStudentTitle: 'Регистрация нового ученика', addTeacherTitle: 'Добавить нового учителя',
        btnAddTeacher: '+ Добавить учителя', allTeachersTitle: 'Список всех учителей и баллы',
        lblFullName: 'Имя и Фамилия', lblUsername: 'Логин',
        lblPassword: 'Пароль', lblPhone: 'Номер телефона', lblTeacherPhoto: 'Фото учителя',
        lblLevel: 'Уровень', lblGroup: 'Код группы', lblFee: 'Ежемесячная оплата (сум)',
        lblPhoto: 'Фото ученика (для профиля)',
        btnAddStudent: 'Сохранить', allStudentsTitle: 'Список всех учеников',
        btnExcel: 'Скачать Excel (.xls)', btnClearHistory: 'Очистить историю', balanceFormTitle: 'Пополнение или списание баланса',
        lblSelectStudent: 'Выберите ученика', lblTxType: 'Тип операции', lblAmount: 'Сумма (сум)', lblDesc: 'Примечание',
        btnSave: 'Сохранить', txHistoryTitle: 'Последние финансовые операции (По дням)', bulkAttTitle: 'Посещаемость по классу',
        lblDate: 'Дата', btnSaveBulk: 'Сохранить посещаемость класса', singleAttTitle: 'Посещаемость одного ученика',
        lblStatus: 'Статус', attHistoryTitle: 'История посещаемости', skillsFormTitle: 'Обновление баллов (0 - 100)',
        lblSelectedPreview: 'ПОКАЗАТЕЛИ ВЫБРАННОГО УЧЕНИКА', rankingTableTitle: 'Рейтинг учеников и средние баллы',
        addLessonTitle: 'Добавить новый урок', lblTitle: 'Название / Заголовок', lblFile: 'Загрузить файл', lblUrl: 'Ссылка (URL)',
        lessonsHistoryTitle: 'История загруженных уроков', addAssignmentTitle: 'Создать домашнее задание', lblDue: 'Срок сдачи',
        assignmentsHistoryTitle: 'История отправленных заданий (По дням)', submissionsHistoryTitle: 'История ответов учеников и оценка (По дням)',
        annTitle: 'Разместить объявление', lblMessage: 'Текст сообщения', scheduleTitle: 'Недельное расписание', lblDay: 'День недели',
        lblTime: 'Время', lblRoom: 'Кабинет / Учитель', clearLogsTitle: 'Журнал очистки истории (По дням)',
        monthlyStatsTitle: 'Месячная статистика', monthlyBadge: 'Месяц', yearlyStatsTitle: 'Годовая статистика', yearlyBadge: 'Год',
        flameTopLabel: '🔥 ТОП-1 ученик года', chartLevels: 'Ученики по уровням', chartTop: 'Рейтинг лучших учеников',
        closeMonthTitle: 'Закрытие месяца (Ежемесячный итог)',
        closeMonthDesc: 'Закрытие выбранного месяца: сохраняет итоги в архив, списывает оплату с баланса, обнуляет баллы, посещаемость, уроки и задания.',
        lblCloseMonth: 'Закрываемый месяц (ГГГГ-ММ)', optChargeFee: 'Списать ежемесячную оплату с баланса',
        optResetSkills: 'Обнулить баллы знаний (до 0)', optClearAttendance: 'Начать посещаемость с нового месяца',
        optClearLessons: 'Очистить уроки', optClearAssignments: 'Очистить задания и ответы',
        btnCloseMonth: 'Закрыть месяц', closedMonthsArchive: 'Архив закрытых месяцев',
        perStudentMonthReportTitle: 'Отчет по каждому ученику за месяц (Посещаемость, ДЗ, Финансы)',
        editModalTitle: 'Редактировать данные ученика', lblNewPass: 'Новый пароль (необязательно)',
        btnCancel: 'Отмена', clearModalTitle: 'Очистить историю (Требуется пароль)',
        clearModalDesc: 'Введите пароль для подтверждения очистки истории:',
        lblAdminPassword: 'Пароль', btnConfirmClear: 'Подтвердить и очистить',
        noClosedMonthsLabel: 'Нет закрытых месяцев'
      }
    };

    let currentLang = localStorage.getItem('lang') || 'uz';
    document.getElementById('langSelect').value = currentLang;

    function applyLanguage(lang) {
      currentLang = lang;
      localStorage.setItem('lang', lang);
      const dict = i18n[lang] || i18n.uz;
      document.querySelectorAll('[data-i18n]').forEach(el => {
        const key = el.getAttribute('data-i18n');
        if (dict[key]) el.textContent = dict[key];
      });
    }
    applyLanguage(currentLang);
    document.getElementById('langSelect').addEventListener('change', (e) => applyLanguage(e.target.value));

    function showToast(msg) {
      const t = document.getElementById('toast');
      t.textContent = msg;
      t.style.display = 'block';
      setTimeout(() => { t.style.display = 'none'; }, 3200);
    }

    function fileToBase64(file) {
      return new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(reader.result);
        reader.onerror = reject;
        reader.readAsDataURL(file);
      });
    }

    function setupImagePreview(inputId, previewId, nameId, cloudIcoId) {
      const inp = document.getElementById(inputId);
      const img = document.getElementById(previewId);
      const nameEl = nameId ? document.getElementById(nameId) : null;
      const cloudEl = cloudIcoId ? document.getElementById(cloudIcoId) : null;
      if (!inp || !img) return;
      inp.addEventListener('change', () => {
        const file = inp.files && inp.files[0];
        if (!file) {
          img.style.display = 'none';
          img.src = '';
          if (cloudEl) cloudEl.style.display = 'inline-flex';
          if (nameEl) nameEl.textContent = 'Rasm yuklash yoki fayl tanlash';
          return;
        }
        if (nameEl) nameEl.textContent = file.name;
        const reader = new FileReader();
        reader.onload = () => {
          img.src = reader.result;
          img.style.display = 'block';
          if (cloudEl) cloudEl.style.display = 'none';
        };
        reader.readAsDataURL(file);
      });
    }
    setupImagePreview('stPhoto', 'stPhotoPreview', 'stPhotoName', 'stCloudIco');
    setupImagePreview('tchPhoto', 'tchPhotoPreview', 'tchPhotoName', 'tchCloudIco');
    setupImagePreview('editPhoto', 'editPhotoPreview', 'editPhotoName', 'editCloudIco');

    const lesFileInp = document.getElementById('lesFile');
    if (lesFileInp) {
      lesFileInp.addEventListener('change', () => {
        const file = lesFileInp.files && lesFileInp.files[0];
        const nameEl = document.getElementById('lesFileName');
        const cloudEl = document.getElementById('lesCloudIco');
        const badgeEl = document.getElementById('lesFileBadge');
        if (!file) {
          if (nameEl) nameEl.textContent = 'Fayl yuklash yoki tanlash';
          if (cloudEl) cloudEl.style.display = 'inline-flex';
          if (badgeEl) badgeEl.style.display = 'none';
          return;
        }
        if (nameEl) nameEl.textContent = file.name;
        if (cloudEl) cloudEl.style.display = 'none';
        if (badgeEl) {
          const ext = (file.name.split('.').pop() || 'FILE').toUpperCase().slice(0, 4);
          badgeEl.textContent = ext;
          badgeEl.style.display = 'inline-flex';
        }
      });
    }

    function exportTableToExcel(filename, headers, rows) {
      let html = `<html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:x="urn:schemas-microsoft-com:office:excel" xmlns="http://www.w3.org/TR/REC-html40">
        <head><meta charset="utf-8" /></head><body><table border="1"><thead><tr>`;
      headers.forEach(h => { html += `<th style="background:#2563eb;color:#ffffff;font-weight:bold;">${escapeHtml(h)}</th>`; });
      html += `</tr></thead><tbody>`;
      rows.forEach(r => {
        html += `<tr>`;
        r.forEach(cell => { html += `<td>${escapeHtml(cell ?? '')}</td>`; });
        html += `</tr>`;
      });
      html += `</tbody></table></body></html>`;

      const blob = new Blob(['\ufeff', html], { type: 'application/vnd.ms-excel;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = filename;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
      showToast('Excel fayli yuklab olindi!');
    }

    async function api(url, options = {}) {
      const res = await fetch(url, {
        ...options,
        headers: {
          'Content-Type': 'application/json',
          'Authorization': 'Bearer ' + token,
          ...(options.headers || {})
        }
      });
      let data = {};
      try {
        data = await res.json();
      } catch (_) {
        data = {};
      }
      if (res.status === 401) {
        localStorage.clear();
        window.location.href = '/index.html';
        throw new Error('Sessiya tugagan (401)');
      }
      if (!res.ok) throw new Error(data.error || `Xatolik (${res.status})`);
      return data;
    }

    function activateSection(tabId) {
      document.querySelectorAll('.tab-btn').forEach(b => {
        b.classList.toggle('active', b.dataset.tab === tabId);
      });
      document.querySelectorAll('.side-nav-item[data-sync-tab]').forEach(sb => {
        sb.classList.toggle('active', sb.dataset.syncTab === tabId);
      });
      document.querySelectorAll('.section').forEach(s => s.classList.remove('active'));
      const targetSec = document.getElementById(tabId);
      if (targetSec) targetSec.classList.add('active');
      if (tabId === 'analyticsTab') renderAnalyticsCharts();
    }

    document.querySelectorAll('.tab-btn').forEach(btn => {
      btn.addEventListener('click', () => activateSection(btn.dataset.tab));
    });

    document.querySelectorAll('.side-nav-item[data-sync-tab]').forEach(btn => {
      btn.addEventListener('click', () => activateSection(btn.dataset.syncTab));
    });

    document.getElementById('logoutBtn').addEventListener('click', () => {
      localStorage.clear();
      window.location.href = '/index.html';
    });

    const todayStr = new Date().toISOString().split('T')[0];
    document.getElementById('bulkAttDate').value = todayStr;
    document.getElementById('singleAttDate').value = todayStr;
    document.getElementById('closeMonthInput').value = new Date().toISOString().slice(0, 7);

    function calcAvg(s) {
      if (s && s.avg_score !== undefined && s.avg_score !== null && !Number.isNaN(Number(s.avg_score))) {
        return Math.round(Number(s.avg_score));
      }
      return Math.round((Number(s.grammar || 0) + Number(s.listening || 0) + Number(s.reading || 0) + Number(s.vocabulary || 0) + Number(s.writing || 0) + Number(s.speaking || 0)) / 6);
    }

    function extractDateKey(rawDate) {
      const s = String(rawDate || '').trim();
      if (!s) return 'Noma’lum sana';
      if (/^\d{4}-\d{2}-\d{2}/.test(s)) return s.slice(0, 10);
      const parsed = new Date(s);
      if (!Number.isNaN(parsed.getTime())) {
        return parsed.toISOString().slice(0, 10);
      }
      return s.slice(0, 10);
    }

    function toggleGroupedHistoryDay(sectionKey, dayKey) {
      const set = expandedGroupsBySection[sectionKey];
      if (!set) return;
      if (set.has(dayKey)) set.delete(dayKey);
      else set.add(dayKey);

      if (sectionKey === 'attendance') renderDailyAttendanceHistory();
      else if (sectionKey === 'transactions') renderDailyTransactionsHistory();
      else if (sectionKey === 'skillEvals') renderDailySkillEvaluationsHistory();
      else if (sectionKey === 'assignments') renderDailyAssignmentsHistory();
      else if (sectionKey === 'submissions') renderDailySubmissionsHistory();
      else if (sectionKey === 'clearLogs') renderDailyClearLogsHistory();
    }

    function renderCollapsibleDayGroups({
      containerId,
      sectionKey,
      items,
      getDateFn,
      renderRowFn,
      tableHeadersHtml,
      buildBadgesFn,
      emptyText
    }) {
      const container = document.getElementById(containerId);
      if (!container) return;

      if (!items || items.length === 0) {
        container.innerHTML = `<div style="text-align:center; color:var(--muted); padding:18px;">${escapeHtml(emptyText)}</div>`;
        return;
      }

      const dayMap = new Map();
      items.forEach(item => {
        const dKey = extractDateKey(getDateFn(item));
        if (!dayMap.has(dKey)) {
          dayMap.set(dKey, { date: dKey, records: [] });
        }
        dayMap.get(dKey).records.push(item);
      });

      const openSet = expandedGroupsBySection[sectionKey] || new Set();
      const days = Array.from(dayMap.values()).sort((a, b) => b.date.localeCompare(a.date));

      container.innerHTML = days.map(d => {
        const isOpen = openSet.has(d.date);
        const extraBadges = typeof buildBadgesFn === 'function' ? buildBadgesFn(d.records, d.date) : '';
        const rowsHtml = d.records.map(renderRowFn).join('');
        const safeSection = escapeHtml(escapeJsStr(sectionKey));
        const safeDate = escapeHtml(escapeJsStr(d.date));

        return `
          <div class="day-group-card ${isOpen ? 'open' : ''}">
            <div class="day-group-header" onclick="toggleGroupedHistoryDay('${safeSection}', '${safeDate}')">
              <div class="day-group-title">
                <span>📅 ${escapeHtml(d.date)}</span>
                <span style="font-size:12px; color:var(--muted);">${d.records.length} ta yozuv</span>
                ${extraBadges}
              </div>
              <div class="day-group-stats">
                <span style="color:var(--muted);">${isOpen ? '▲ Yopish' : '▼ Ochish'}</span>
              </div>
            </div>
            <div class="day-group-body">
              <table>
                <thead><tr>${tableHeadersHtml}</tr></thead>
                <tbody>${rowsHtml}</tbody>
              </table>
            </div>
          </div>
        `;
      }).join('');
    }

    function openClearModal(sectionKey) {
      pendingCloseMonthData = null;
      const dict = i18n[currentLang] || i18n.uz;
      document.getElementById('authModalTitle').textContent = dict.clearModalTitle;
      document.getElementById('authModalDesc').textContent = dict.clearModalDesc;
      document.getElementById('authModalSubmitBtn').textContent = dict.btnConfirmClear;
      document.getElementById('clearSectionKey').value = sectionKey;
      document.getElementById('clearAdminPass').value = '';
      document.getElementById('clearHistoryModal').classList.add('open');
      document.getElementById('clearAdminPass').focus();
    }

    function openCloseMonthConfirmModal(payload) {
      pendingCloseMonthData = payload;
      document.getElementById('authModalTitle').textContent = `Oyni yopish (${payload.month_key}) — Parol talab qilinadi`;
      document.getElementById('authModalDesc').textContent = `${payload.month_key} oyini yopish uchun admin parolini kiriting:`;
      document.getElementById('authModalSubmitBtn').textContent = 'Tasdiqlash va oyni yopish';
      document.getElementById('clearSectionKey').value = '__close_month__';
      document.getElementById('clearAdminPass').value = '';
      document.getElementById('clearHistoryModal').classList.add('open');
      document.getElementById('clearAdminPass').focus();
    }

    function openDeleteMonthCloseModal(monthKey) {
      pendingCloseMonthData = { deleteMonthKey: monthKey };
      document.getElementById('authModalTitle').textContent = `Oy yopilishini o‘chirish (${monthKey}) — Parol talab qilinadi`;
      document.getElementById('authModalDesc').textContent = `${monthKey} oy arxivini o‘chirish uchun admin parolini kiriting:`;
      document.getElementById('authModalSubmitBtn').textContent = 'Tasdiqlash va o‘chirish';
      document.getElementById('clearSectionKey').value = '__delete_month_close__';
      document.getElementById('clearAdminPass').value = '';
      document.getElementById('clearHistoryModal').classList.add('open');
      document.getElementById('clearAdminPass').focus();
    }

    document.getElementById('closeClearModalBtn').addEventListener('click', () => {
      pendingCloseMonthData = null;
      document.getElementById('clearHistoryModal').classList.remove('open');
    });

    document.getElementById('clearHistoryForm').addEventListener('submit', async (e) => {
      e.preventDefault();
      const section = document.getElementById('clearSectionKey').value;
      const password = document.getElementById('clearAdminPass').value.trim();

      if (!password) {
        showToast('Parolni kiriting!');
        return;
      }

      if (section === '__close_month__' && pendingCloseMonthData) {
        try {
          const res = await api('/api/admin/close-month', {
            method: 'POST',
            body: JSON.stringify({
              ...pendingCloseMonthData,
              password
            })
          });
          pendingCloseMonthData = null;
          document.getElementById('clearHistoryModal').classList.remove('open');
          showToast(res.message || 'Oy muvaffaqiyatli yopildi!');
          loadAllAdminData();
        } catch (err) {
          showToast(err.message);
        }
        return;
      }

      if (section === '__delete_month_close__' && pendingCloseMonthData && pendingCloseMonthData.deleteMonthKey) {
        try {
          const mk = encodeURIComponent(pendingCloseMonthData.deleteMonthKey);
          const res = await api(`/api/admin/monthly-close/${mk}`, {
            method: 'DELETE',
            body: JSON.stringify({ password })
          });
          pendingCloseMonthData = null;
          document.getElementById('clearHistoryModal').classList.remove('open');
          showToast(res.message || 'Oy yopilishi o‘chirildi!');
          loadAllAdminData();
        } catch (err) {
          showToast(err.message);
        }
        return;
      }

      try {
        const res = await api('/api/admin/clear-history', {
          method: 'POST',
          body: JSON.stringify({ section, password })
        });
        document.getElementById('clearHistoryModal').classList.remove('open');
        showToast(res.message);
        loadAllAdminData();
      } catch (err) {
        showToast(err.message);
      }
    });

    function renderHomeDashboardOverview() {
      const topStBody = document.getElementById('homeTopStudentsBody');
      if (topStBody) {
        const rankedSt = [...studentsCache].sort((a, b) => calcAvg(b) - calcAvg(a)).slice(0, 5);
        topStBody.innerHTML = rankedSt.length
          ? rankedSt.map((s, idx) => `
              <tr>
                <td><b>${idx + 1}</b></td>
                <td><b>${escapeHtml(s.full_name)}</b></td>
                <td>${escapeHtml(s.level || '-')} (${escapeHtml(s.group_name || '-')})</td>
                <td><span class="badge-ok">${calcAvg(s)}%</span></td>
              </tr>
            `).join('')
          : '<tr><td colspan="4" style="text-align:center;color:var(--muted);">Ma’lumot yo‘q</td></tr>';
      }

      const topTchBody = document.getElementById('homeTopTeachersBody');
      if (topTchBody) {
        const rankedTch = [...teachersCache].sort((a, b) => Number(b.avg_score || 0) - Number(a.avg_score || 0)).slice(0, 5);
        topTchBody.innerHTML = rankedTch.length
          ? rankedTch.map((t, idx) => {
              const sc = Number(t.avg_score || 0);
              const pillCls = sc >= 80 ? 'score-high' : (sc >= 50 ? 'score-mid' : 'score-low');
              return `
                <tr>
                  <td><b>${idx + 1}</b></td>
                  <td><b>${escapeHtml(t.full_name)}</b></td>
                  <td>${t.students_count || 0} ta o‘quvchi</td>
                  <td><span class="teacher-score-pill ${pillCls}">⭐ ${sc}%</span></td>
                </tr>
              `;
            }).join('')
          : '<tr><td colspan="4" style="text-align:center;color:var(--muted);">O‘qituvchilar yo‘q</td></tr>';
      }

      const txBody = document.getElementById('homeRecentTxBody');
      if (txBody) {
        const recentTx = txCache.slice(0, 6);
        txBody.innerHTML = recentTx.length
          ? recentTx.map(t => `
              <tr>
                <td><b>${escapeHtml(t.full_name)}</b></td>
                <td>${t.type === 'deposit' ? '<span class="badge-ok">+ Deposit</span>' : '<span class="badge-low">- Charge</span>'}</td>
                <td><b>${formatUzs(t.amount)}</b></td>
                <td>${escapeHtml(t.created_at || '-')}</td>
              </tr>
            `).join('')
          : '<tr><td colspan="4" style="text-align:center;color:var(--muted);">Operatsiyalar yo‘q</td></tr>';
      }
    }

    function getUniqueStudentGroups() {
      const set = new Set();
      studentsCache.forEach(s => {
        String(s.group_name || '')
          .split(',')
          .map(g => g.trim())
          .filter(Boolean)
          .forEach(g => set.add(g));
      });
      return Array.from(set).sort((a, b) => a.localeCompare(b, undefined, { numeric: true }));
    }

    function syncAttendanceClassSelectors() {
      const groups = getUniqueStudentGroups();
      const classSel = document.getElementById('attClassSelect');
      const histGroupSel = document.getElementById('attHistoryGroupFilter');

      if (classSel) {
        const prev = classSel.value;
        classSel.innerHTML =
          `<option value="ALL">Barcha sinflar (${studentsCache.length})</option>` +
          groups.map(g => {
            const cnt = studentsCache.filter(s =>
              String(s.group_name || '').split(',').map(x => x.trim()).includes(g)
            ).length;
            return `<option value="${escapeHtml(g)}">Sinf / Guruh ${escapeHtml(g)} (${cnt} ta)</option>`;
          }).join('');
        if (prev === 'ALL' || groups.includes(prev)) {
          classSel.value = prev;
        } else if (groups.length > 0) {
          classSel.value = groups[0];
        }
      }

      if (histGroupSel) {
        const prevHist = histGroupSel.value;
        histGroupSel.innerHTML =
          `<option value="ALL">Barcha guruhlar</option>` +
          groups.map(g => `<option value="${escapeHtml(g)}">Guruh ${escapeHtml(g)}</option>`).join('');
        if (prevHist === 'ALL' || groups.includes(prevHist)) {
          histGroupSel.value = prevHist;
        }
      }
    }

    function renderClassAttendanceRows() {
      const tbody = document.getElementById('bulkAttendanceBody');
      const badge = document.getElementById('attClassCountBadge');
      if (!tbody) return;

      const selectedGroup = document.getElementById('attClassSelect')?.value || 'ALL';
      const list = selectedGroup === 'ALL'
        ? studentsCache
        : studentsCache.filter(s =>
            String(s.group_name || '').split(',').map(x => x.trim()).includes(selectedGroup)
          );

      if (badge) {
        badge.textContent = selectedGroup === 'ALL'
          ? `Barcha sinflar: ${list.length} ta o‘quvchi`
          : `Guruh ${selectedGroup}: ${list.length} ta o‘quvchi`;
      }

      if (list.length === 0) {
        tbody.innerHTML = `<tr><td colspan="4" style="text-align:center;color:var(--muted);">Tanlangan sinfda o‘quvchilar topilmadi</td></tr>`;
        return;
      }

      tbody.innerHTML = list.map(s => `
        <tr>
          <td><b>${escapeHtml(s.full_name)}</b></td>
          <td><b>${escapeHtml(s.group_name || '-')}</b></td>
          <td>${escapeHtml(s.level || '-')}</td>
          <td>
            <select class="bulk-att-select" data-student-id="${s.id}" style="width:140px; padding:6px 10px;">
              <option value="present" selected>present</option>
              <option value="absent">absent</option>
              <option value="excused">excused</option>
            </select>
          </td>
        </tr>
      `).join('');
    }

    function renderDailyAttendanceHistory() {
      const dateFilter = (document.getElementById('attHistoryDateFilter')?.value || '').trim();
      const groupFilter = document.getElementById('attHistoryGroupFilter')?.value || 'ALL';

      const filtered = attCache.filter(a => {
        const matchDate = !dateFilter || extractDateKey(a.lesson_date) === dateFilter;
        const aGroup = String(a.group_name || '').trim();
        const matchGroup = groupFilter === 'ALL' || aGroup.split(',').map(x => x.trim()).includes(groupFilter);
        return matchDate && matchGroup;
      });

      renderCollapsibleDayGroups({
        containerId: 'dailyAttendanceHistoryList',
        sectionKey: 'attendance',
        items: filtered,
        getDateFn: a => a.lesson_date,
        tableHeadersHtml: '<th>Student</th><th>Group</th><th>Status</th>',
        buildBadgesFn: (records) => {
          let present = 0, absent = 0, excused = 0;
          const groups = new Set();
          records.forEach(r => {
            const st = String(r.status || '').toLowerCase();
            if (st === 'present') present += 1;
            else if (st === 'excused') excused += 1;
            else absent += 1;
            if (r.group_name) {
              String(r.group_name).split(',').map(g => g.trim()).filter(Boolean).forEach(g => groups.add(g));
            }
          });
          const gText = Array.from(groups).join(', ') || '-';
          return `
            <span class="badge-ok">Guruh: ${escapeHtml(gText)}</span>
            <span class="badge-ok">Keldi: ${present}</span>
            <span class="badge-low">Kelmadi: ${absent}</span>
            ${excused > 0 ? `<span class="btn-fee">Sababli: ${excused}</span>` : ''}
          `;
        },
        renderRowFn: r => `
          <tr>
            <td><b>${escapeHtml(r.full_name)}</b></td>
            <td>${escapeHtml(r.group_name || '-')}</td>
            <td><span class="${r.status === 'present' ? 'badge-ok' : 'badge-low'}">${escapeHtml(r.status)}</span></td>
          </tr>
        `,
        emptyText: 'Tanlangan sana/guruh bo‘yicha davomat yozuvlari topilmadi'
      });
    }

    function renderDailyTransactionsHistory() {
      const dateFilter = (document.getElementById('txHistoryDateFilter')?.value || '').trim();
      const filtered = txCache.filter(t => !dateFilter || extractDateKey(t.created_at) === dateFilter);

      renderCollapsibleDayGroups({
        containerId: 'dailyTransactionsHistoryList',
        sectionKey: 'transactions',
        items: filtered,
        getDateFn: t => t.created_at,
        tableHeadersHtml: '<th>Date</th><th>Student</th><th>Group</th><th>Type</th><th>Amount</th><th>Note</th>',
        buildBadgesFn: (records) => {
          const dep = records.filter(x => x.type === 'deposit').reduce((s, x) => s + normalizeMoneyValue(x.amount), 0);
          const chg = records.filter(x => x.type !== 'deposit').reduce((s, x) => s + normalizeMoneyValue(x.amount), 0);
          return `
            <span class="badge-ok">+ Kirim: ${formatUzs(dep)}</span>
            ${chg > 0 ? `<span class="badge-low">- Yechim: ${formatUzs(chg)}</span>` : ''}
          `;
        },
        renderRowFn: t => `
          <tr>
            <td>${escapeHtml(t.created_at)}</td>
            <td><b>${escapeHtml(t.full_name)}</b></td>
            <td>${escapeHtml(t.group_name || '-')}</td>
            <td>${t.type === 'deposit' ? '<span class="badge-ok">+ Deposit</span>' : '<span class="badge-low">- Charge</span>'}</td>
            <td><b>${formatUzs(t.amount)}</b></td>
            <td>${escapeHtml(t.description || '-')}</td>
          </tr>
        `,
        emptyText: 'Tanlangan sana bo‘yicha moliyaviy operatsiyalar topilmadi'
      });
    }

    function renderDailySkillEvaluationsHistory() {
      const dateFilter = (document.getElementById('skillHistoryDateFilter')?.value || '').trim();
      const filtered = skillEvalsCache.filter(ev => !dateFilter || extractDateKey(ev.created_at) === dateFilter);

      renderCollapsibleDayGroups({
        containerId: 'dailySkillEvalsHistoryList',
        sectionKey: 'skillEvals',
        items: filtered,
        getDateFn: ev => ev.created_at,
        tableHeadersHtml: '<th>Vaqt</th><th>O‘quvchi</th><th>Grammar</th><th>Listening</th><th>Reading</th><th>Vocab</th><th>Writing</th><th>Speaking</th><th>Kim qo‘ydi</th><th>Amal</th>',
        renderRowFn: ev => `
          <tr>
            <td>${escapeHtml(ev.created_at || '-')}</td>
            <td><b>${escapeHtml(ev.full_name)}</b></td>
            <td>${ev.grammar}%</td>
            <td>${ev.listening}%</td>
            <td>${ev.reading}%</td>
            <td>${ev.vocabulary}%</td>
            <td>${ev.writing}%</td>
            <td>${ev.speaking}%</td>
            <td>${escapeHtml(ev.created_by || '-')}</td>
            <td><button class="btn-del" onclick="deleteSkillEvaluation(${Number(ev.id)})">O‘chirish</button></td>
          </tr>
        `,
        emptyText: 'Tanlangan sana bo‘yicha baholash yozuvlari topilmadi'
      });
    }

    function renderDailyAssignmentsHistory() {
      const dateFilter = (document.getElementById('assignHistoryDateFilter')?.value || '').trim();
      const filtered = assignmentsListCache.filter(a => !dateFilter || extractDateKey(a.created_at || a.due_date) === dateFilter);

      renderCollapsibleDayGroups({
        containerId: 'dailyAssignmentsHistoryList',
        sectionKey: 'assignments',
        items: filtered,
        getDateFn: a => a.created_at || a.due_date,
        tableHeadersHtml: '<th>#</th><th>Title</th><th>Description</th><th>Level</th><th>Due</th><th>Created</th><th>Action</th>',
        renderRowFn: (a, idx) => `
          <tr>
            <td><b>${idx + 1}</b></td>
            <td><b>${escapeHtml(a.title)}</b></td>
            <td>${escapeHtml(a.description || '-')}</td>
            <td>${escapeHtml(a.level)}</td>
            <td>${escapeHtml(a.due_date || '-')}</td>
            <td>${escapeHtml(a.created_at || '-')}</td>
            <td><button class="btn-del" onclick="deleteAssignment(${Number(a.id)})">O‘chirish</button></td>
          </tr>
        `,
        emptyText: 'Tanlangan sana bo‘yicha topshiriqlar topilmadi'
      });
    }

    function renderDailySubmissionsHistory() {
      const dateFilter = (document.getElementById('subHistoryDateFilter')?.value || '').trim();
      const filtered = submissionsListCache.filter(sub => !dateFilter || extractDateKey(sub.submitted_at || sub.created_at) === dateFilter);

      renderCollapsibleDayGroups({
        containerId: 'dailySubmissionsHistoryList',
        sectionKey: 'submissions',
        items: filtered,
        getDateFn: sub => sub.submitted_at || sub.created_at,
        tableHeadersHtml: '<th>Student</th><th>Assignment</th><th>Answer</th><th>Link</th><th>Grade (0-100)</th><th>Feedback</th><th>Action</th>',
        renderRowFn: sub => `
          <tr>
            <td><b>${escapeHtml(sub.full_name)}</b></td>
            <td>${escapeHtml(sub.assignment_title)}</td>
            <td>${escapeHtml(sub.answer_text || '-')}</td>
            <td>${sub.answer_url ? `<a href="${escapeHtml(sub.answer_url)}" target="_blank">Havola</a>` : '-'}</td>
            <td><input type="number" id="grade_${Number(sub.id)}" min="0" max="100" value="${escapeHtml(sub.grade ?? '')}" style="width:75px;" /></td>
            <td><input type="text" id="fb_${Number(sub.id)}" value="${escapeHtml(sub.teacher_feedback || '')}" style="width:140px;" /></td>
            <td><button class="btn-primary" style="padding:7px 12px;font-size:12px;" onclick="gradeSubmission(${Number(sub.id)})">Baholash</button></td>
          </tr>
        `,
        emptyText: 'Tanlangan sana bo‘yicha javoblar topilmadi'
      });
    }

    function renderDailyClearLogsHistory() {
      const dateFilter = (document.getElementById('clearLogsDateFilter')?.value || '').trim();
      const filtered = clearLogsCache.filter(log => !dateFilter || extractDateKey(log.cleared_at) === dateFilter);

      renderCollapsibleDayGroups({
        containerId: 'dailyClearLogsHistoryList',
        sectionKey: 'clearLogs',
        items: filtered,
        getDateFn: log => log.cleared_at,
        tableHeadersHtml: '<th>#</th><th>Section</th><th>Cleared By</th><th>Time</th>',
        renderRowFn: (log, idx) => `
          <tr>
            <td><b>${idx + 1}</b></td>
            <td><b>${escapeHtml(log.section_key)}</b></td>
            <td>${escapeHtml(log.cleared_by)}</td>
            <td>${escapeHtml(log.cleared_at)}</td>
          </tr>
        `,
        emptyText: 'Tanlangan sana bo‘yicha audit yozuvlari topilmadi'
      });
    }

    document.getElementById('attClassSelect')?.addEventListener('change', renderClassAttendanceRows);
    document.getElementById('attHistoryDateFilter')?.addEventListener('change', renderDailyAttendanceHistory);
    document.getElementById('attHistoryGroupFilter')?.addEventListener('change', renderDailyAttendanceHistory);
    document.getElementById('resetAttHistoryFilterBtn')?.addEventListener('click', () => {
      const df = document.getElementById('attHistoryDateFilter');
      const gf = document.getElementById('attHistoryGroupFilter');
      if (df) df.value = '';
      if (gf) gf.value = 'ALL';
      renderDailyAttendanceHistory();
    });

    document.getElementById('txHistoryDateFilter')?.addEventListener('change', renderDailyTransactionsHistory);
    document.getElementById('resetTxHistoryFilterBtn')?.addEventListener('click', () => {
      const el = document.getElementById('txHistoryDateFilter');
      if (el) el.value = '';
      renderDailyTransactionsHistory();
    });

    document.getElementById('skillHistoryDateFilter')?.addEventListener('change', renderDailySkillEvaluationsHistory);
    document.getElementById('resetSkillHistoryFilterBtn')?.addEventListener('click', () => {
      const el = document.getElementById('skillHistoryDateFilter');
      if (el) el.value = '';
      renderDailySkillEvaluationsHistory();
    });

    document.getElementById('assignHistoryDateFilter')?.addEventListener('change', renderDailyAssignmentsHistory);
    document.getElementById('resetAssignHistoryFilterBtn')?.addEventListener('click', () => {
      const el = document.getElementById('assignHistoryDateFilter');
      if (el) el.value = '';
      renderDailyAssignmentsHistory();
    });

    document.getElementById('subHistoryDateFilter')?.addEventListener('change', renderDailySubmissionsHistory);
    document.getElementById('resetSubHistoryFilterBtn')?.addEventListener('click', () => {
      const el = document.getElementById('subHistoryDateFilter');
      if (el) el.value = '';
      renderDailySubmissionsHistory();
    });

    document.getElementById('clearLogsDateFilter')?.addEventListener('change', renderDailyClearLogsHistory);
    document.getElementById('resetClearLogsFilterBtn')?.addEventListener('click', () => {
      const el = document.getElementById('clearLogsDateFilter');
      if (el) el.value = '';
      renderDailyClearLogsHistory();
    });

    document.getElementById('markAllPresentBtn')?.addEventListener('click', () => {
      document.querySelectorAll('.bulk-att-select').forEach(sel => { sel.value = 'present'; });
      showToast('Barchasi Present qilindi');
    });

    document.getElementById('markAllAbsentBtn')?.addEventListener('click', () => {
      document.querySelectorAll('.bulk-att-select').forEach(sel => { sel.value = 'absent'; });
      showToast('Barchasi Absent qilindi');
    });

    async function loadAllAdminData() {
      try {
        const [
          students,
          teachers,
          teacherSchedules,
          txs,
          atts,
          skillEvals,
          lessons,
          assignData,
          anns,
          schs,
          clearLogs,
          closingData
        ] = await Promise.all([
          api('/api/admin/students'),
          api('/api/admin/teachers'),
          api('/api/admin/teacher-schedules').catch(() => []),
          api('/api/admin/transactions'),
          api('/api/admin/attendance'),
          api('/api/admin/skill-evaluations'),
          api('/api/admin/lessons'),
          api('/api/admin/assignments'),
          api('/api/announcements'),
          api('/api/schedules'),
          api('/api/admin/clear-logs'),
          api('/api/admin/monthly-closings')
        ]);

        studentsCache = students;
        teachersCache = teachers;
        teacherSchedulesCache = Array.isArray(teacherSchedules) ? teacherSchedules : [];
        txCache = txs;
        attCache = atts;
        skillEvalsCache = skillEvals;
        assignmentsListCache = assignData.assignments || [];
        submissionsListCache = assignData.submissions || [];
        clearLogsCache = clearLogs;
        monthlyClosingsCache = closingData.closings || [];
        studentReportsCache = closingData.student_reports || [];
        yearlyLeadersCache = closingData.yearly_leaders || [];

        const totalIncome = txs.filter(t => t.type === 'deposit').reduce((acc, t) => acc + normalizeMoneyValue(t.amount), 0);
        const avgAll = students.length > 0 ? Math.round(students.reduce((acc, s) => acc + calcAvg(s), 0) / students.length) : 0;
        const lowBalCount = students.filter(s => normalizeMoneyValue(s.balance) < normalizeMoneyValue(s.monthly_fee)).length;

        document.getElementById('kpiTotalStudents').textContent = students.length;
        document.getElementById('kpiTotalIncome').textContent = formatUzs(totalIncome);
        document.getElementById('kpiAvgScore').textContent = avgAll + '%';
        document.getElementById('kpiLowBalance').textContent = lowBalCount;

        renderHomeDashboardOverview();
        renderStudentsTable();
        renderTeachersTable();
        renderTeacherSchedules();

        const optionsHtml = students.map(s => `<option value="${s.id}">${escapeHtml(s.full_name)} (${escapeHtml(s.group_name || '-')} — ${escapeHtml(s.level || 'Starter')})</option>`).join('');
        ['finStudentSelect', 'singleAttStudent', 'skStudentSelect'].forEach(id => {
          const el = document.getElementById(id);
          if (el) {
            const prevVal = el.value;
            el.innerHTML = optionsHtml;
            if (prevVal && students.some(s => String(s.id) === String(prevVal))) {
              el.value = prevVal;
            }
          }
        });

        syncAttendanceClassSelectors();
        renderClassAttendanceRows();
        renderDailyAttendanceHistory();
        renderDailyTransactionsHistory();
        renderDailySkillEvaluationsHistory();
        renderDailyAssignmentsHistory();
        renderDailySubmissionsHistory();
        renderDailyClearLogsHistory();

        updateSkillPreview();

        const ranked = [...students].sort((a, b) => calcAvg(b) - calcAvg(a));
        document.getElementById('skillsRankingBody').innerHTML = ranked.map((s, idx) => {
          const avg = calcAvg(s);
          const mClass = idx === 0 ? 'm-1' : (idx === 1 ? 'm-2' : (idx === 2 ? 'm-3' : ''));
          const badge = idx < 3 ? `<span class="medal ${mClass}">${idx + 1}</span>` : `<b>${idx + 1}</b>`;
          const avatarHtml = renderAvatarImg(s.photo_url, s.full_name, 'rank-st-avatar');
          return `
            <tr>
              <td>${badge}</td>
              <td><div class="rank-st-cell">${avatarHtml}<b>${escapeHtml(s.full_name)}</b></div></td>
              <td>${escapeHtml(s.level)}</td>
              <td>${s.grammar}%</td><td>${s.listening}%</td><td>${s.reading}%</td>
              <td>${s.vocabulary}%</td><td>${s.writing}%</td><td>${s.speaking}%</td>
              <td><span class="badge-ok">${avg}%</span></td>
              <td><button class="btn-select" onclick="selectStudentForSkill(${Number(s.id)})">Tanlash</button></td>
            </tr>
          `;
        }).join('');

        document.getElementById('lessonsAdminBody').innerHTML = lessons.map(l => {
          const links = [];
          if (l.file_url) {
            links.push(`<a href="${escapeHtml(l.file_url)}" target="_blank" download="${escapeHtml(l.file_name || 'darslik')}">📎 ${escapeHtml(l.file_name || 'Yuklangan fayl')}</a>`);
          }
          if (l.material_url) {
            links.push(`<a href="${escapeHtml(l.material_url)}" target="_blank">🔗 Havola</a>`);
          }
          return `
            <tr>
              <td>#${l.id}</td><td><b>${escapeHtml(l.title)}</b></td><td>${escapeHtml(l.level)}</td>
              <td>${links.length > 0 ? links.join(' | ') : '-'}</td>
              <td><button class="btn-del" onclick="deleteLesson(${Number(l.id)})">O‘chirish</button></td>
            </tr>
          `;
        }).join('');

        document.getElementById('announcementsAdminBody').innerHTML = anns.map(a => `
          <tr>
            <td><b>${escapeHtml(a.title)}</b><br><small style="color:var(--muted);">${escapeHtml(a.message)}</small></td>
            <td>${escapeHtml(a.target_level)}</td>
            <td><button class="btn-del" onclick="deleteAnn(${Number(a.id)})">O‘chirish</button></td>
          </tr>
        `).join('');

        document.getElementById('schedulesAdminBody').innerHTML = schs.map(s => `
          <tr>
            <td><b>${escapeHtml(s.group_name)}</b> (${escapeHtml(s.level)})</td>
            <td>${escapeHtml(s.day_of_week)} • ${escapeHtml(s.lesson_time)}</td>
            <td>${escapeHtml(s.room_or_teacher)}</td>
            <td><button class="btn-del" onclick="deleteSch(${Number(s.id)})">O‘chirish</button></td>
          </tr>
        `).join('');

        renderMonthlyClosingsTable();
        populateReportFilters();
        renderStudentMonthlyReports();

        if (document.getElementById('analyticsTab').classList.contains('active')) {
          renderAnalyticsCharts();
        }
      } catch (err) {
        showToast(err.message);
      }
    }

    function renderTeachersTable() {
      const tbody = document.getElementById('teachersTableBody');
      if (!tbody) return;
      if (teachersCache.length === 0) {
        tbody.innerHTML = '<tr><td colspan="9" style="text-align:center;color:var(--muted);">Hozircha o‘qituvchilar qo‘shilmagan</td></tr>';
        return;
      }
      tbody.innerHTML = teachersCache.map(t => {
        const avatarHtml = renderAvatarImg(t.photo_url, t.full_name, 'st-avatar');

        const groupsStr = Array.isArray(t.groups_list) && t.groups_list.length > 0
          ? t.groups_list.join(', ')
          : '-';
        const stCount = Number(t.students_count || 0);
        const avgSc = Number(t.avg_score || 0);
        const scoreCls = avgSc >= 80 ? 'score-high' : (avgSc >= 50 ? 'score-mid' : 'score-low');

        return `
          <tr>
            <td>#${t.id}</td>
            <td>${avatarHtml}</td>
            <td><b>${escapeHtml(t.full_name)}</b></td>
            <td>${escapeHtml(t.username)}</td>
            <td>${escapeHtml(t.phone || '-')}</td>
            <td><b>${escapeHtml(groupsStr)}</b></td>
            <td>${stCount} ta</td>
            <td><span class="teacher-score-pill ${scoreCls}">⭐ ${avgSc}%</span></td>
            <td><button class="btn-del" onclick="deleteTeacher(${Number(t.id)})">O‘chirish</button></td>
          </tr>
        `;
      }).join('');
    }

    function renderTeacherSchedules() {
      const teacherSel = document.getElementById('tschTeacherSelect');
      const filterSel = document.getElementById('filterTeacherScheduleSelect');
      const tbody = document.getElementById('teacherSchedulesBody');

      if (teacherSel) {
        const prevVal = teacherSel.value;
        teacherSel.innerHTML = `<option value="">O‘qituvchini tanlang...</option>` + teachersCache.map(t =>
          `<option value="${t.id}">${escapeHtml(t.full_name)} (@${escapeHtml(t.username)})</option>`
        ).join('');
        if (prevVal) teacherSel.value = prevVal;
      }

      if (filterSel) {
        const prevFilter = filterSel.value;
        filterSel.innerHTML = `<option value="">Barcha o‘qituvchilar</option>` + teachersCache.map(t =>
          `<option value="${t.id}">${escapeHtml(t.full_name)}</option>`
        ).join('');
        if (prevFilter) filterSel.value = prevFilter;
      }

      if (!tbody) return;
      const selectedTeacherId = filterSel ? filterSel.value : '';
      const list = selectedTeacherId
        ? teacherSchedulesCache.filter(item => String(item.teacher_id) === String(selectedTeacherId))
        : teacherSchedulesCache;

      if (list.length === 0) {
        tbody.innerHTML = '<tr><td colspan="7" style="text-align:center;color:var(--muted);">Hozircha ustozlar uchun dars jadvali tuzilmagan</td></tr>';
        return;
      }

      tbody.innerHTML = list.map((item, idx) => {
        const roomNote = [item.room_name, item.note].filter(Boolean).join(' • ') || '-';
        return `
          <tr>
            <td><b>${idx + 1}</b></td>
            <td><b>${escapeHtml(item.teacher_name || 'O‘qituvchi')}</b></td>
            <td><b>${escapeHtml(item.group_name)}</b> (${escapeHtml(item.level || 'Starter')})</td>
            <td>${escapeHtml(item.days_of_week)}</td>
            <td><span class="badge-ok">${escapeHtml(item.lesson_time)}</span></td>
            <td>${escapeHtml(roomNote)}</td>
            <td><button class="btn-del" onclick="deleteTeacherSchedule(${Number(item.id)})">O‘chirish</button></td>
          </tr>
        `;
      }).join('');
    }

    document.getElementById('filterTeacherScheduleSelect')?.addEventListener('change', renderTeacherSchedules);

    document.getElementById('teacherScheduleForm')?.addEventListener('submit', async (e) => {
      e.preventDefault();
      try {
        const res = await api('/api/admin/teacher-schedules', {
          method: 'POST',
          body: JSON.stringify({
            teacher_id: Number(document.getElementById('tschTeacherSelect').value),
            level: document.getElementById('tschLevel').value,
            group_name: document.getElementById('tschGroup').value.trim(),
            days_of_week: document.getElementById('tschDays').value.trim(),
            lesson_time: document.getElementById('tschTime').value.trim(),
            room_name: document.getElementById('tschRoom').value.trim(),
            note: document.getElementById('tschNote').value.trim()
          })
        });
        showToast(res.message || 'O‘qituvchiga dars jadvali saqlandi!');
        e.target.reset();
        document.getElementById('tschLevel').value = 'Starter';
        document.getElementById('tschGroup').value = '1001';
        loadAllAdminData();
      } catch (err) {
        showToast(err.message);
      }
    });

    async function deleteTeacherSchedule(id) {
      if (!confirm('Ushbu dars jadvalini o‘chirmoqchimisiz?')) return;
      try {
        await api(`/api/admin/teacher-schedules/${id}`, { method: 'DELETE' });
        showToast('Dars jadvali o‘chirildi!');
        loadAllAdminData();
      } catch (err) {
        showToast(err.message);
      }
    }

    function renderMonthlyClosingsTable() {
      const tbody = document.getElementById('monthlyClosingsBody');
      if (!tbody) return;
      if (monthlyClosingsCache.length === 0) {
        const dict = i18n[currentLang] || i18n.uz;
        tbody.innerHTML = `<tr><td colspan="7" style="text-align:center; color:var(--muted);">${dict.noClosedMonthsLabel}</td></tr>`;
        return;
      }
      tbody.innerHTML = monthlyClosingsCache.map(c => {
        const safeMonthAttr = escapeHtml(escapeJsStr(c.month_key));
        return `
          <tr>
            <td><b>${escapeHtml(c.month_key)}</b></td>
            <td>${c.students_count} ta</td>
            <td><span class="badge-ok">${c.avg_score}%</span></td>
            <td>${c.avg_attendance}%</td>
            <td><span class="${normalizeMoneyValue(c.total_debt) > 0 ? 'badge-low' : 'badge-ok'}">${formatUzs(c.total_debt)}</span></td>
            <td>${escapeHtml(c.closed_at || '-')}</td>
            <td><button type="button" class="btn-del" onclick="openDeleteMonthCloseModal('${safeMonthAttr}')">O‘chirish</button></td>
          </tr>
        `;
      }).join('');
    }

    function populateReportFilters() {
      const monthSel = document.getElementById('reportMonthFilter');
      const studentSel = document.getElementById('reportStudentFilter');
      if (!monthSel || !studentSel) return;

      const prevMonth = monthSel.value;
      const prevStudent = studentSel.value;

      const uniqueMonths = [...new Set(studentReportsCache.map(r => r.month_key))];
      monthSel.innerHTML = `<option value="">Barcha yopilgan oylar</option>` +
        uniqueMonths.map(m => `<option value="${escapeHtml(m)}">${escapeHtml(m)}</option>`).join('');
      if (uniqueMonths.includes(prevMonth)) monthSel.value = prevMonth;

      const studentMap = new Map();
      studentReportsCache.forEach(r => {
        if (!studentMap.has(String(r.student_id))) {
          studentMap.set(String(r.student_id), r.full_name);
        }
      });
      studentSel.innerHTML = `<option value="">Barcha o‘quvchilar</option>` +
        Array.from(studentMap.entries()).map(([id, name]) =>
          `<option value="${escapeHtml(id)}">${escapeHtml(name)}</option>`
        ).join('');
      if (studentMap.has(prevStudent)) studentSel.value = prevStudent;
    }

    function renderStudentMonthlyReports() {
      const tbody = document.getElementById('studentMonthReportBody');
      if (!tbody) return;
      const mFilter = document.getElementById('reportMonthFilter')?.value || '';
      const sFilter = document.getElementById('reportStudentFilter')?.value || '';

      const filtered = studentReportsCache.filter(r => {
        const matchM = !mFilter || r.month_key === mFilter;
        const matchS = !sFilter || String(r.student_id) === sFilter;
        return matchM && matchS;
      });

      if (filtered.length === 0) {
        tbody.innerHTML = `<tr><td colspan="6" style="text-align:center; color:var(--muted);">Tanlangan filtr bo‘yicha oylik hisobot topilmadi</td></tr>`;
        return;
      }

      tbody.innerHTML = filtered.map(r => {
        const hwScoreText = r.homework_avg !== null && r.homework_avg !== undefined
          ? `<span class="badge-ok">O‘rtacha: ${r.homework_avg}%</span>`
          : `<span class="badge-low">Baholanmagan</span>`;
        const hwDetailText = `${r.homework_graded_count || 0}/${r.homework_total_count || 0} ta vazifa`;
        const balAfter = normalizeMoneyValue(r.balance_after);
        const balClass = balAfter < 0 ? 'badge-low' : 'badge-ok';

        return `
          <tr>
            <td><b>${escapeHtml(r.month_key)}</b></td>
            <td>
              <b>${escapeHtml(r.full_name)}</b><br>
              <small style="color:var(--muted);">${escapeHtml(r.level)} • ${escapeHtml(r.group_name)}</small>
            </td>
            <td>
              <span class="${Number(r.attendance_percent) >= 75 ? 'badge-ok' : 'badge-low'}">${r.attendance_percent}%</span><br>
              <small style="color:var(--muted);">Kelgan: ${r.present_count}/${r.total_count} • Kelmagan: ${r.absent_count || 0}</small>
            </td>
            <td>
              ${hwScoreText}<br>
              <small style="color:var(--muted);">${hwDetailText}</small>
            </td>
            <td>
              <span class="${balClass}">Qoldiq: ${formatUzs(balAfter)}</span><br>
              <small style="color:var(--muted);">Oldin: ${formatUzs(r.balance_before)} | To‘lov: -${formatUzs(r.monthly_fee)}</small>
            </td>
            <td><span class="badge-ok">${r.avg_score}%</span></td>
          </tr>
        `;
      }).join('');
    }

    document.getElementById('reportMonthFilter')?.addEventListener('change', renderStudentMonthlyReports);
    document.getElementById('reportStudentFilter')?.addEventListener('change', renderStudentMonthlyReports);

    document.getElementById('closeMonthBtn').addEventListener('click', () => {
      const month_key = document.getElementById('closeMonthInput').value;
      if (!month_key) {
        showToast('Iltimos, yopiladigan oyni tanlang!');
        return;
      }
      openCloseMonthConfirmModal({
        month_key,
        charge_fee: document.getElementById('optChargeFee').checked,
        reset_skills: document.getElementById('optResetSkills').checked,
        clear_month_attendance: document.getElementById('optClearAttendance').checked,
        clear_lessons: document.getElementById('optClearLessons').checked,
        clear_assignments: document.getElementById('optClearAssignments').checked
      });
    });

    function renderStudentsTable() {
      const search = document.getElementById('searchStudentInput').value.toLowerCase().trim();
      const lvl = document.getElementById('filterLevelSelect').value;

      const filtered = studentsCache.filter(s => {
        const matchText = s.full_name.toLowerCase().includes(search) ||
                          s.username.toLowerCase().includes(search) ||
                          (s.group_name || '').toLowerCase().includes(search);
        const matchLvl = (lvl === 'ALL') || (s.level === lvl);
        return matchText && matchLvl;
      });

      document.getElementById('studentsTableBody').innerHTML = filtered.map(s => {
        const normBal = normalizeMoneyValue(s.balance);
        const normFee = normalizeMoneyValue(s.monthly_fee);
        const isLow = normBal < normFee;
        const avatarHtml = renderAvatarImg(s.photo_url, s.full_name, 'st-avatar');
        const safeNameJs = escapeHtml(escapeJsStr(s.full_name));
        return `
          <tr>
            <td>#${s.id}</td>
            <td><div class="st-name-cell">${avatarHtml}<b>${escapeHtml(s.full_name)}</b></div></td>
            <td>${escapeHtml(s.username)}</td>
            <td>${escapeHtml(s.level)}</td>
            <td>${escapeHtml(s.group_name || '-')}</td>
            <td>
              <b>${formatUzs(normBal)}</b><br>
              <span class="${isLow ? 'badge-low' : 'badge-ok'}">${isLow ? 'Kam' : 'OK'}</span>
            </td>
            <td><b>${calcAvg(s)}%</b></td>
            <td>
              <button class="btn-fee" onclick="chargeMonthlyFee(${Number(s.id)}, ${normFee}, '${safeNameJs}')">-Oylik</button>
              <button class="btn-edit" onclick="openEditModal(${Number(s.id)})">Tahrir</button>
              <button class="btn-del" onclick="deleteStudent(${Number(s.id)})">O‘chirish</button>
            </td>
          </tr>
        `;
      }).join('');
    }

    document.getElementById('searchStudentInput').addEventListener('input', renderStudentsTable);
    document.getElementById('filterLevelSelect').addEventListener('change', renderStudentsTable);

    document.getElementById('exportStudentsExcelBtn').addEventListener('click', () => {
      const headers = ['ID', 'Ism Familiya', 'Login', 'Level', 'Group', 'Balans (so‘m)', 'Oylik to‘lov', 'O‘rtacha ball (%)'];
      const rows = studentsCache.map(s => [
        s.id,
        s.full_name,
        s.username,
        s.level,
        s.group_name,
        normalizeMoneyValue(s.balance),
        normalizeMoneyValue(s.monthly_fee),
        calcAvg(s)
      ]);
      exportTableToExcel('Empower_Oquvchilar.xls', headers, rows);
    });

    document.getElementById('exportTeachersExcelBtn').addEventListener('click', () => {
      const headers = ['ID', 'Ism Familiya', 'Login', 'Telefon nomer', 'Guruhlari', 'O‘quvchilar soni', 'Ustoz Balli (%)'];
      const rows = teachersCache.map(t => [
        t.id,
        t.full_name,
        t.username,
        t.phone || '-',
        Array.isArray(t.groups_list) ? t.groups_list.join(', ') : '-',
        t.students_count || 0,
        t.avg_score || 0
      ]);
      exportTableToExcel('Empower_Oqituvchilar.xls', headers, rows);
    });

    document.getElementById('exportFinanceExcelBtn').addEventListener('click', () => {
      const headers = ['Sana', 'O‘quvchi', 'Guruh', 'Turi', 'Summa (so‘m)', 'Izoh'];
      const rows = txCache.map(t => [t.created_at, t.full_name, t.group_name, t.type, normalizeMoneyValue(t.amount), t.description]);
      exportTableToExcel('Empower_Buxgalteriya.xls', headers, rows);
    });

    document.getElementById('exportAttendanceExcelBtn').addEventListener('click', () => {
      const headers = ['Sana', 'O‘quvchi', 'Guruh', 'Holati'];
      const rows = attCache.map(a => [a.lesson_date, a.full_name, a.group_name, a.status]);
      exportTableToExcel('Empower_Davomat.xls', headers, rows);
    });

    function renderAnalyticsCharts() {
      const levelCounts = {};
      studentsCache.forEach(s => { levelCounts[s.level] = (levelCounts[s.level] || 0) + 1; });

      if (levelsChartInstance) levelsChartInstance.destroy();
      levelsChartInstance = new Chart(document.getElementById('levelsChart'), {
        type: 'doughnut',
        data: {
          labels: Object.keys(levelCounts),
          datasets: [{ data: Object.values(levelCounts), backgroundColor: ['#3b82f6', '#10b981', '#8b5cf6', '#f59e0b', '#ef4444', '#06b6d4', '#ec4899'] }]
        },
        options: { responsive: true, maintainAspectRatio: false }
      });

      const top5 = [...studentsCache].sort((a, b) => calcAvg(b) - calcAvg(a)).slice(0, 6);
      if (topStudentsChartInstance) topStudentsChartInstance.destroy();
      topStudentsChartInstance = new Chart(document.getElementById('topStudentsChart'), {
        type: 'bar',
        data: {
          labels: top5.map(s => s.full_name),
          datasets: [{ label: 'O‘rtacha ball (%)', data: top5.map(s => calcAvg(s)), backgroundColor: '#e11d48', borderRadius: 8 }]
        },
        options: { responsive: true, maintainAspectRatio: false, scales: { y: { beginAtZero: true, max: 100 } } }
      });

      const sortedTeachers = [...teachersCache].sort((a, b) => Number(b.avg_score || 0) - Number(a.avg_score || 0));
      const teachersChartEl = document.getElementById('teachersScoreChart');
      if (teachersChartEl) {
        if (teachersScoreChartInstance) teachersScoreChartInstance.destroy();
        teachersScoreChartInstance = new Chart(teachersChartEl, {
          type: 'bar',
          data: {
            labels: sortedTeachers.length ? sortedTeachers.map(t => t.full_name) : ['Ustozlar yo‘q'],
            datasets: [{
              label: 'Ustoz balli (%)',
              data: sortedTeachers.length ? sortedTeachers.map(t => Number(t.avg_score || 0)) : [0],
              backgroundColor: '#10b981',
              borderRadius: 8
            }]
          },
          options: { responsive: true, maintainAspectRatio: false, scales: { y: { beginAtZero: true, max: 100 } } }
        });
      }

      const monthMap = {};
      txCache.filter(t => t.type === 'deposit').forEach(t => {
        const mKey = (t.created_at || '').slice(0, 7) || 'Noma’lum';
        monthMap[mKey] = (monthMap[mKey] || 0) + normalizeMoneyValue(t.amount);
      });
      const mLabels = Object.keys(monthMap).sort();
      const mValues = mLabels.map(k => monthMap[k]);

      if (monthlyChartInstance) monthlyChartInstance.destroy();
      monthlyChartInstance = new Chart(document.getElementById('monthlyChart'), {
        type: 'bar',
        data: {
          labels: mLabels.length ? mLabels : ['Hozircha yo‘q'],
          datasets: [{
            label: 'Oylik tushum (so‘m)',
            data: mValues.length ? mValues : [0],
            backgroundColor: '#10b981',
            borderRadius: 8
          }]
        },
        options: { responsive: true, maintainAspectRatio: false }
      });

      const topYearly = yearlyLeadersCache[0];
      const topPhotoEl = document.getElementById('yearlyTopStudentPhoto');
      const topLetterEl = document.getElementById('yearlyTopStudentLetter');

      if (topYearly) {
        document.getElementById('yearlyTopStudentName').textContent = `🔥 ${topYearly.full_name} (${topYearly.level || ''})`;
        document.getElementById('yearlyTopStudentScore').textContent = `${topYearly.yearly_avg}%`;
        const matchedTop = studentsCache.find(st => Number(st.id) === Number(topYearly.student_id));
        if (matchedTop && matchedTop.photo_url) {
          topPhotoEl.src = safeAvatarUrl(matchedTop.photo_url);
          topPhotoEl.style.display = 'block';
          topLetterEl.style.display = 'none';
        } else {
          topPhotoEl.style.display = 'none';
          topLetterEl.style.display = 'inline-flex';
          topLetterEl.textContent = (topYearly.full_name || '🔥')[0].toUpperCase();
        }
      } else {
        const liveLeader = [...studentsCache].sort((a, b) => calcAvg(b) - calcAvg(a))[0];
        if (liveLeader) {
          document.getElementById('yearlyTopStudentName').textContent = `🔥 ${liveLeader.full_name} (${liveLeader.level})`;
          document.getElementById('yearlyTopStudentScore').textContent = `${calcAvg(liveLeader)}%`;
          if (liveLeader.photo_url) {
            topPhotoEl.src = safeAvatarUrl(liveLeader.photo_url);
            topPhotoEl.style.display = 'block';
            topLetterEl.style.display = 'none';
          } else {
            topPhotoEl.style.display = 'none';
            topLetterEl.style.display = 'inline-flex';
            topLetterEl.textContent = (liveLeader.full_name || '🔥')[0].toUpperCase();
          }
        } else {
          document.getElementById('yearlyTopStudentName').textContent = '🔥 -';
          document.getElementById('yearlyTopStudentScore').textContent = '0%';
          topPhotoEl.style.display = 'none';
          topLetterEl.style.display = 'inline-flex';
          topLetterEl.textContent = '🔥';
        }
      }

      const yearMap = {};
      txCache.filter(t => t.type === 'deposit').forEach(t => {
        const yKey = (t.created_at || '').slice(0, 4) || 'Noma’lum';
        yearMap[yKey] = (yearMap[yKey] || 0) + normalizeMoneyValue(t.amount);
      });
      const yLabels = Object.keys(yearMap).sort();
      const yValues = yLabels.map(k => yearMap[k]);

      if (yearlyChartInstance) yearlyChartInstance.destroy();
      yearlyChartInstance = new Chart(document.getElementById('yearlyChart'), {
        type: 'line',
        data: {
          labels: yLabels.length ? yLabels : ['2026'],
          datasets: [{
            label: 'Yillik jami tushum (so‘m)',
            data: yValues.length ? yValues : [0],
            borderColor: '#f59e0b',
            backgroundColor: 'rgba(245, 158, 11, 0.2)',
            fill: true,
            tension: 0.35
          }]
        },
        options: { responsive: true, maintainAspectRatio: false }
      });
    }

    function updateSkillPreview() {
      const id = Number(document.getElementById('skStudentSelect').value);
      const st = studentsCache.find(s => s.id === id);
      if (!st) return;
      document.getElementById('previewStudentName').textContent = `${st.full_name} (${st.level})`;
      document.getElementById('skGrammar').value = Number(st.grammar || 0);
      document.getElementById('skListening').value = Number(st.listening || 0);
      document.getElementById('skReading').value = Number(st.reading || 0);
      document.getElementById('skVocabulary').value = Number(st.vocabulary || 0);
      document.getElementById('skWriting').value = Number(st.writing || 0);
      document.getElementById('skSpeaking').value = Number(st.speaking || 0);
      recalcLivePreview();
    }

    function recalcLivePreview() {
      const vals = ['skGrammar', 'skListening', 'skReading', 'skVocabulary', 'skWriting', 'skSpeaking']
        .map(id => Number(document.getElementById(id).value || 0));
      const avg = Math.round(vals.reduce((a, b) => a + b, 0) / 6);
      document.getElementById('previewAvgScore').textContent = avg + '%';
      document.getElementById('previewStatusTag').textContent = avg >= 85 ? 'A’lo natija' : (avg >= 65 ? 'Yaxshi' : 'Ko‘proq mashq kerak');
    }

    document.getElementById('skStudentSelect').addEventListener('change', updateSkillPreview);
    document.querySelectorAll('.skill-input').forEach(inp => inp.addEventListener('input', recalcLivePreview));

    function selectStudentForSkill(id) {
      document.getElementById('skStudentSelect').value = id;
      updateSkillPreview();
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }

    async function chargeMonthlyFee(studentId, feeAmount, studentName) {
      const cleanFee = normalizeMoneyValue(feeAmount);
      if (!confirm(`${studentName} hisobidan ${formatUzs(cleanFee)} oylik to‘lov yechilsinmi?`)) return;
      try {
        await api('/api/admin/balance', {
          method: 'POST',
          body: JSON.stringify({ student_id: studentId, amount: cleanFee, type: 'charge', description: 'Oylik kurs to‘lovi yechildi' })
        });
        showToast('Oylik to‘lov yechildi!');
        loadAllAdminData();
      } catch (err) { showToast(err.message); }
    }

    function openEditModal(id) {
      const st = studentsCache.find(s => s.id === id);
      if (!st) return;
      document.getElementById('editId').value = st.id;
      document.getElementById('editName').value = st.full_name;
      document.getElementById('editLevel').value = st.level;
      document.getElementById('editGroup').value = st.group_name || getDefaultGroupForLevel(st.level);
      document.getElementById('editFee').value = normalizeMoneyValue(st.monthly_fee);
      document.getElementById('editBalance').value = normalizeMoneyValue(st.balance);
      document.getElementById('editNewPass').value = '';
      document.getElementById('editPhoto').value = '';
      document.getElementById('editPhotoName').textContent = 'Yangi rasm yuklash yoki tanlash';
      const editPrev = document.getElementById('editPhotoPreview');
      const editCloud = document.getElementById('editCloudIco');
      if (st.photo_url) {
        editPrev.src = safeAvatarUrl(st.photo_url);
        editPrev.style.display = 'block';
        if (editCloud) editCloud.style.display = 'none';
      } else {
        editPrev.src = '';
        editPrev.style.display = 'none';
        if (editCloud) editCloud.style.display = 'inline-flex';
      }
      document.getElementById('editModal').classList.add('open');
    }
    document.getElementById('closeEditModalBtn').addEventListener('click', () => document.getElementById('editModal').classList.remove('open'));

    document.getElementById('editStudentForm').addEventListener('submit', async (e) => {
      e.preventDefault();
      const id = Number(document.getElementById('editId').value);
      const st = studentsCache.find(s => Number(s.id) === id);
      const newBal = normalizeMoneyValue(document.getElementById('editBalance').value);
      const oldBal = st ? normalizeMoneyValue(st.balance) : newBal;
      const diff = newBal - oldBal;

      const photoFile = document.getElementById('editPhoto').files[0];
      let photo_base64 = null;
      if (photoFile) {
        if (photoFile.size > 2 * 1024 * 1024) {
          showToast('Rasm hajmi 2MB dan oshmasligi kerak!');
          return;
        }
        photo_base64 = await fileToBase64(photoFile);
      }

      try {
        const res = await api(`/api/admin/students/${id}`, {
          method: 'PUT',
          body: JSON.stringify({
            full_name: document.getElementById('editName').value,
            level: document.getElementById('editLevel').value,
            group_name: document.getElementById('editGroup').value,
            monthly_fee: normalizeMoneyValue(document.getElementById('editFee').value),
            new_password: document.getElementById('editNewPass').value,
            photo_base64
          })
        });

        if (diff !== 0) {
          await api('/api/admin/balance', {
            method: 'POST',
            body: JSON.stringify({
              student_id: id,
              amount: Math.abs(diff),
              type: diff > 0 ? 'deposit' : 'charge',
              description: 'Tahrirlash orqali balans to‘g‘rilandi'
            })
          });
        }

        document.getElementById('editModal').classList.remove('open');
        showToast(res.message);
        loadAllAdminData();
      } catch (err) { showToast(err.message); }
    });

    document.getElementById('addStudentForm').addEventListener('submit', async (e) => {
      e.preventDefault();
      const photoFile = document.getElementById('stPhoto').files[0];
      let photo_base64 = null;
      if (photoFile) {
        if (photoFile.size > 2 * 1024 * 1024) {
          showToast('Rasm hajmi 2MB dan oshmasligi kerak!');
          return;
        }
        photo_base64 = await fileToBase64(photoFile);
      }

      try {
        const res = await api('/api/admin/students', {
          method: 'POST',
          body: JSON.stringify({
            full_name: document.getElementById('stName').value,
            username: document.getElementById('stUser').value,
            password: document.getElementById('stPass').value,
            level: document.getElementById('stLevel').value,
            group_name: document.getElementById('stGroup').value,
            monthly_fee: normalizeMoneyValue(document.getElementById('stFee').value),
            photo_base64
          })
        });
        showToast(res.message);
        e.target.reset();
        document.getElementById('stLevel').value = 'Starter';
        document.getElementById('stGroup').value = '1001';
        document.getElementById('stFee').value = '100000';
        document.getElementById('stPhotoPreview').style.display = 'none';
        document.getElementById('stCloudIco').style.display = 'inline-flex';
        document.getElementById('stPhotoName').textContent = 'Rasm yuklash yoki fayl tanlash';
        loadAllAdminData();
      } catch (err) { showToast(err.message); }
    });

    document.getElementById('addTeacherForm').addEventListener('submit', async (e) => {
      e.preventDefault();
      const photoFile = document.getElementById('tchPhoto').files[0];
      let photo_base64 = null;
      if (photoFile) {
        if (photoFile.size > 2 * 1024 * 1024) {
          showToast('Rasm hajmi 2MB dan oshmasligi kerak!');
          return;
        }
        photo_base64 = await fileToBase64(photoFile);
      }

      try {
        const res = await api('/api/admin/teachers', {
          method: 'POST',
          body: JSON.stringify({
            full_name: document.getElementById('tchName').value,
            username: document.getElementById('tchUser').value,
            password: document.getElementById('tchPass').value,
            phone: document.getElementById('tchPhone').value,
            photo_base64
          })
        });
        showToast(res.message);
        e.target.reset();
        document.getElementById('tchPhotoPreview').style.display = 'none';
        document.getElementById('tchCloudIco').style.display = 'inline-flex';
        document.getElementById('tchPhotoName').textContent = 'Rasm yuklash yoki fayl tanlash';
        loadAllAdminData();
      } catch (err) { showToast(err.message); }
    });

    async function deleteTeacher(id) {
      if (!confirm('O‘qituvchini o‘chirmoqchimisiz?')) return;
      try {
        await api(`/api/admin/teachers/${id}`, { method: 'DELETE' });
        showToast('O‘qituvchi o‘chirildi!');
        loadAllAdminData();
      } catch (err) { showToast(err.message); }
    }

    async function deleteStudent(id) {
      if (!confirm('O‘quvchini o‘chirmoqchimisiz?')) return;
      try {
        await api(`/api/admin/students/${id}`, { method: 'DELETE' });
        showToast('O‘quvchi o‘chirildi!');
        loadAllAdminData();
      } catch (err) { showToast(err.message); }
    }

    document.getElementById('balanceForm').addEventListener('submit', async (e) => {
      e.preventDefault();
      try {
        const res = await api('/api/admin/balance', {
          method: 'POST',
          body: JSON.stringify({
            student_id: Number(document.getElementById('finStudentSelect').value),
            type: document.getElementById('finType').value,
            amount: normalizeMoneyValue(document.getElementById('finAmount').value),
            description: document.getElementById('finDesc').value
          })
        });
        expandedGroupsBySection.transactions.add(todayStr);
        showToast(res.message); e.target.reset(); loadAllAdminData();
      } catch (err) { showToast(err.message); }
    });

    document.getElementById('saveBulkAttBtn').addEventListener('click', async () => {
      const lesson_date = document.getElementById('bulkAttDate').value;
      const selects = document.querySelectorAll('.bulk-att-select');
      const records = Array.from(selects).map(sel => ({ student_id: Number(sel.dataset.studentId), status: sel.value }));
      if (!lesson_date || records.length === 0) {
        showToast('Sana yoki o‘quvchilar ro‘yxati bo‘sh!');
        return;
      }
      try {
        const res = await api('/api/admin/attendance/bulk', { method: 'POST', body: JSON.stringify({ lesson_date, records }) });
        expandedGroupsBySection.attendance.add(lesson_date);
        showToast(res.message); loadAllAdminData();
      } catch (err) { showToast(err.message); }
    });

    document.getElementById('singleAttForm').addEventListener('submit', async (e) => {
      e.preventDefault();
      const lessonDate = document.getElementById('singleAttDate').value;
      try {
        const res = await api('/api/admin/attendance', {
          method: 'POST',
          body: JSON.stringify({
            student_id: Number(document.getElementById('singleAttStudent').value),
            lesson_date: lessonDate,
            status: document.getElementById('singleAttStatus').value
          })
        });
        if (lessonDate) expandedGroupsBySection.attendance.add(lessonDate);
        showToast(res.message); loadAllAdminData();
      } catch (err) { showToast(err.message); }
    });

    document.getElementById('skillsForm').addEventListener('submit', async (e) => {
      e.preventDefault();
      const id = document.getElementById('skStudentSelect').value;
      try {
        const res = await api(`/api/admin/skills/${id}`, {
          method: 'PUT',
          body: JSON.stringify({
            grammar: Number(document.getElementById('skGrammar').value),
            listening: Number(document.getElementById('skListening').value),
            reading: Number(document.getElementById('skReading').value),
            vocabulary: Number(document.getElementById('skVocabulary').value),
            writing: Number(document.getElementById('skWriting').value),
            speaking: Number(document.getElementById('skSpeaking').value)
          })
        });
        expandedGroupsBySection.skillEvals.add(todayStr);
        showToast(res.message); loadAllAdminData();
      } catch (err) { showToast(err.message); }
    });

    async function deleteSkillEvaluation(evalId) {
      if (!confirm('Ushbu qo‘yilgan bahoni o‘chirmoqchimisiz?')) return;
      try {
        await api(`/api/admin/skill-evaluations/${evalId}`, { method: 'DELETE' });
        showToast('Baholash yozuvi o‘chirildi!');
        loadAllAdminData();
      } catch (err) { showToast(err.message); }
    }

    document.getElementById('lessonForm').addEventListener('submit', async (e) => {
      e.preventDefault();
      const fileObj = document.getElementById('lesFile').files[0];
      let file_base64 = null, file_name = null;
      if (fileObj) {
        if (fileObj.size > 10 * 1024 * 1024) { showToast('Fayl hajmi 10MB dan oshmasligi kerak!'); return; }
        file_base64 = await fileToBase64(fileObj);
        file_name = fileObj.name;
      }
      try {
        const res = await api('/api/admin/lessons', {
          method: 'POST',
          body: JSON.stringify({
            title: document.getElementById('lesTitle').value,
            level: document.getElementById('lesLevel').value,
            material_url: document.getElementById('lesUrl').value,
            description: document.getElementById('lesDesc').value,
            file_base64, file_name
          })
        });
        showToast(res.message); e.target.reset();
        document.getElementById('lesLevel').value = 'ALL';
        const lName = document.getElementById('lesFileName');
        const lCloud = document.getElementById('lesCloudIco');
        const lBadge = document.getElementById('lesFileBadge');
        if (lName) lName.textContent = 'Fayl yuklash yoki tanlash';
        if (lCloud) lCloud.style.display = 'inline-flex';
        if (lBadge) lBadge.style.display = 'none';
        loadAllAdminData();
      } catch (err) { showToast(err.message); }
    });

    async function deleteLesson(id) {
      try {
        await api(`/api/admin/lessons/${id}`, { method: 'DELETE' });
        showToast('Darslik o‘chirildi!'); loadAllAdminData();
      } catch (err) { showToast(err.message); }
    }

    document.getElementById('assignmentForm').addEventListener('submit', async (e) => {
      e.preventDefault();
      try {
        const res = await api('/api/admin/assignments', {
          method: 'POST',
          body: JSON.stringify({
            title: document.getElementById('asTitle').value,
            level: document.getElementById('asLevel').value,
            due_date: document.getElementById('asDue').value,
            description: document.getElementById('asDesc').value
          })
        });
        expandedGroupsBySection.assignments.add(todayStr);
        showToast(res.message); e.target.reset();
        document.getElementById('asLevel').value = 'ALL';
        loadAllAdminData();
      } catch (err) { showToast(err.message); }
    });

    async function deleteAssignment(id) {
      if (!confirm('Ushbu topshiriqni o‘chirmoqchimisiz?')) return;
      try {
        await api(`/api/admin/assignments/${id}`, { method: 'DELETE' });
        showToast('Topshiriq o‘chirildi!');
        loadAllAdminData();
      } catch (err) { showToast(err.message); }
    }

    async function gradeSubmission(subId) {
      const grade = Number(document.getElementById(`grade_${subId}`).value);
      const teacher_feedback = document.getElementById(`fb_${subId}`).value;
      try {
        const res = await api(`/api/admin/submissions/${subId}/grade`, {
          method: 'PUT', body: JSON.stringify({ grade, teacher_feedback })
        });
        showToast(res.message); loadAllAdminData();
      } catch (err) { showToast(err.message); }
    }

    document.getElementById('announcementForm').addEventListener('submit', async (e) => {
      e.preventDefault();
      try {
        await api('/api/admin/announcements', {
          method: 'POST',
          body: JSON.stringify({
            title: document.getElementById('annTitle').value,
            target_level: document.getElementById('annLevel').value,
            message: document.getElementById('annMsg').value
          })
        });
        showToast('E’lon joylandi!'); e.target.reset();
        document.getElementById('annLevel').value = 'ALL';
        loadAllAdminData();
      } catch (err) { showToast(err.message); }
    });
    async function deleteAnn(id) {
      try {
        await api(`/api/admin/announcements/${id}`, { method: 'DELETE' });
        showToast('E’lon o‘chirildi!');
        loadAllAdminData();
      } catch (err) { showToast(err.message); }
    }

    document.getElementById('scheduleForm').addEventListener('submit', async (e) => {
      e.preventDefault();
      try {
        await api('/api/admin/schedules', {
          method: 'POST',
          body: JSON.stringify({
            group_name: document.getElementById('schGroup').value,
            level: document.getElementById('schLevel').value,
            day_of_week: document.getElementById('schDay').value,
            lesson_time: document.getElementById('schTime').value,
            room_or_teacher: document.getElementById('schRoom').value
          })
        });
        showToast('Jadval qo‘shildi!'); e.target.reset();
        document.getElementById('schLevel').value = 'Starter';
        loadAllAdminData();
      } catch (err) { showToast(err.message); }
    });
    async function deleteSch(id) {
      try {
        await api(`/api/admin/schedules/${id}`, { method: 'DELETE' });
        showToast('Jadval o‘chirildi!');
        loadAllAdminData();
      } catch (err) { showToast(err.message); }
    }

    loadAllAdminData();
  </script>
</body>
</html>
