import NavbarLogo from "../../../../shared/components/logo/NavbarLogo.jsx";
import { X } from "lucide-react";

function MobileHeader({ setMobileOpen }) {
  return (
    <div className="flex-col lg:hidden">
      <div className="mb-4 flex justify-between">
        <NavbarLogo />

        {/* Close Button */}
        <button
          onClick={() => setMobileOpen(false)}
          className="
            flex
            h-9
            w-9
            items-center
            justify-center
            rounded-lg
            text-gray-400
            transition
            hover:bg-[var(--color-overlay-hover)]
            hover:text-white
          "
          title="Close sidebar"
        >
          <X size={20} />
        </button>
      </div>

      {/* Divider */}
      <div className="my-3 border-t border-[var(--color-border)]" />
    </div>
  );
}

export default MobileHeader;
