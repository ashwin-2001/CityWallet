import type { Screen } from "../lib/city-wallet";

const NAV_ITEMS: { id: Screen; label: string; icon: string }[] = [
  { id: "today", label: "Today", icon: "/icons/calendar.svg" },
  { id: "pay", label: "Pay", icon: "/icons/wallet.svg" },
  { id: "agent", label: "Live", icon: "/icons/dashboard.svg" },
  { id: "stamps", label: "Stamps", icon: "/icons/stamps.svg" },
  { id: "me", label: "Me", icon: "/icons/person.svg" },
];

type Props = {
  screen: Screen;
  onScreen: (s: Screen) => void;
};

export default function BottomNav({ screen, onScreen }: Props) {
  return (
    <nav className="bottomNav">
      {NAV_ITEMS.map((item) => (
        <button
          key={item.id}
          className={screen === item.id ? "navItem active" : "navItem"}
          onClick={() => onScreen(item.id)}
        >
          <img
            aria-hidden="true"
            className="navIcon"
            src={item.icon}
            alt=""
          />
          <span className="navLabel">{item.label}</span>
        </button>
      ))}
    </nav>
  );
}
