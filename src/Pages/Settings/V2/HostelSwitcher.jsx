import React, { useMemo, useState } from "react";
import PropTypes from "prop-types";
import { useDispatch, useSelector } from "react-redux";
import { useLocation, useNavigate } from "react-router-dom";
import Cookies from "universal-cookie";
import { BuildingOfficeIcon, CheckIcon, ChevronDownIcon, CreditCardIcon, PlusIcon } from "@heroicons/react/24/outline";
import { DsAvatar, DsIcon, DsPopover, DsSearchField } from "../../../DesignSystem";
import { StoreSelectedHostelAction } from "../../../Redux/Action/LoginAction";
import { useHasPermission } from "../../../Utils/Permission";

const cookies = new Cookies();
const SEARCH_FROM = 7; // show the search box once the list gets long

const imageOf = (hostel) => (hostel?.mainImage && hostel.mainImage !== "0" ? hostel.mainImage : undefined);
const initialsOf = (hostel) =>
  hostel?.initials ||
  (hostel?.name || "?")
    .split(/\s+/)
    .slice(0, 2)
    .map((word) => word[0])
    .join("");

/**
 * Current property in the settings top bar (ClickUp-style workspace switcher).
 * The chip shows which property every setting applies to; the panel repeats it
 * with its plan, quick links, and the other properties to switch to. Switching
 * does what the main sidebar's switcher does (redux + cookie + localStorage),
 * then reopens the same settings page under the new property id.
 */
function HostelSwitcher({ planName, onGo }) {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const location = useLocation();
  const hostels = useSelector((state) => state.UsersList?.hostelList);
  const selectedId = useSelector((state) => state.login?.selectedHostel_Id);
  const [search, setSearch] = useState("");
  const { canReadModule: canSeeBilling } = useHasPermission("Subscription");

  const list = useMemo(() => (Array.isArray(hostels) ? hostels : []), [hostels]);
  const current = list.find((hostel) => String(hostel.hostelId) === String(selectedId));
  const query = search.trim().toLowerCase();
  const filtered = useMemo(
    () => (query ? list.filter((hostel) => `${hostel.name} ${hostel.city || ""}`.toLowerCase().includes(query)) : list),
    [list, query],
  );

  if (!current) return null;

  const switchTo = (hostel, close) => {
    close();
    setSearch("");
    if (String(hostel.hostelId) === String(selectedId)) return;
    // Same writes as Sidebar.handleHostelId: Sidebar re-reads the cookie and redux id.
    cookies.set("selected_hostelId", hostel.hostelId, { path: "/" });
    localStorage.setItem("selectedHostelName", hostel.name);
    dispatch({ type: "SAVE_RESPONSE_HOSTEL", payload: hostel.hostelId });
    dispatch(StoreSelectedHostelAction(hostel.hostelId));
    const parts = location.pathname.split("/");
    if (parts[1] === "settings" && parts.length > 2) {
      parts[2] = hostel.hostelId;
      navigate(parts.join("/"));
    }
  };

  const quickLink = (icon, label, route, close) => (
    <button
      type="button"
      onClick={() => {
        close();
        onGo(route);
      }}
      className="flex h-[32px] flex-1 items-center justify-center gap-[6px] rounded-[var(--ds-radius-sm)] border-[1px] border-solid border-[color:var(--ds-border-strong)] bg-[var(--ds-bg-surface)] px-[10px] text-[13px] font-medium leading-[18px] text-[color:var(--ds-text-default)] transition-colors duration-150 hover:bg-[var(--ds-bg-surface-hover)]"
    >
      <DsIcon src={icon} size={16} />
      {label}
    </button>
  );

  return (
    <DsPopover
      align="left"
      width={320}
      label="Switch property"
      trigger={({ open, toggle }) => (
        <button
          type="button"
          onClick={toggle}
          aria-expanded={open}
          aria-haspopup="dialog"
          title={`Settings for ${current.name}`}
          className={`flex h-[36px] max-w-[240px] items-center gap-[8px] rounded-[var(--ds-radius-sm)] border-[1px] border-solid py-[4px] pl-[4px] pr-[8px] transition-colors duration-150 ${
            open
              ? "border-[color:var(--ds-bg-primary)] bg-[var(--ds-bg-primary-subtle)]"
              : "border-[color:var(--ds-border-default)] bg-[var(--ds-bg-surface-subtle)] hover:bg-[var(--ds-bg-surface-hover)]"
          }`}
        >
          <DsAvatar size={26} src={imageOf(current)} initials={initialsOf(current)} alt="" />
          <span className="hidden min-w-0 truncate text-[14px] sm:block font-semibold leading-[20px] text-[color:var(--ds-text-default)]">{current.name}</span>
          <DsIcon
            src={ChevronDownIcon}
            size={16}
            className={`shrink-0 text-[color:var(--ds-text-secondary)] transition-transform duration-200 ${open ? "rotate-180" : ""}`}
          />
        </button>
      )}
    >
      {({ close }) => (
        <div className="-m-[8px] flex flex-col gap-[12px]">
          {/* Current property */}
          <div className="flex items-center gap-[12px]">
            <DsAvatar size={40} src={imageOf(current)} initials={initialsOf(current)} alt="" />
            <div className="flex min-w-0 flex-col">
              <span className="truncate text-[15px] font-semibold leading-[21px] text-[color:var(--ds-text-default)]">{current.name}</span>
              <span className="text-[12px] leading-[17px] text-[color:var(--ds-text-secondary)]">
                {planName}
                {canSeeBilling && " · "}
                {canSeeBilling && (
                <button
                  type="button"
                  onClick={() => {
                    close();
                    onGo("allplans");
                  }}
                  className="font-medium text-[color:var(--ds-text-primary)] hover:underline"
                >
                  Upgrade
                </button>
                )}
              </span>
            </div>
          </div>
          <div className="flex gap-[8px]">
            {quickLink(BuildingOfficeIcon, "Manage PG", "manage-pg", close)}
            {canSeeBilling && quickLink(CreditCardIcon, "Billing", "subscription", close)}
          </div>

          <div className="-mx-[12px] h-[1px] bg-[var(--ds-border-default)]" />

          <div className="flex flex-col gap-[6px]">
            <span className="px-[4px] text-[11px] font-semibold uppercase leading-[16px] tracking-[0.6px] text-[color:var(--ds-text-placeholder)]">
              Switch property
            </span>
            {list.length >= SEARCH_FROM && <DsSearchField value={search} onChange={setSearch} placeholder="Search properties" label="Search properties" />}
            <ul className="m-0 flex max-h-[260px] list-none flex-col gap-[2px] overflow-y-auto p-0">
              {filtered.map((hostel) => {
                const active = String(hostel.hostelId) === String(selectedId);
                return (
                  <li key={hostel.hostelId}>
                    <button
                      type="button"
                      aria-current={active || undefined}
                      onClick={() => switchTo(hostel, close)}
                      className={`flex w-full items-center gap-[10px] rounded-[var(--ds-radius-sm)] px-[8px] py-[6px] text-left transition-colors duration-150 ${
                        active ? "bg-[var(--ds-bg-primary-subtle)]" : "hover:bg-[var(--ds-bg-surface-hover)]"
                      }`}
                    >
                      <DsAvatar size={28} src={imageOf(hostel)} initials={initialsOf(hostel)} alt="" />
                      <span className="flex min-w-0 flex-1 flex-col">
                        <span className={`truncate text-[14px] leading-[20px] ${active ? "font-semibold text-[color:var(--ds-text-primary)]" : "font-medium text-[color:var(--ds-text-default)]"}`}>
                          {hostel.name}
                        </span>
                        {hostel.city && <span className="truncate text-[12px] leading-[16px] text-[color:var(--ds-text-secondary)]">{hostel.city}</span>}
                      </span>
                      {active && <DsIcon src={CheckIcon} size={16} className="shrink-0 text-[color:var(--ds-text-primary)]" />}
                    </button>
                  </li>
                );
              })}
              {filtered.length === 0 && (
                <li className="px-[8px] py-[6px] text-[13px] leading-[18px] text-[color:var(--ds-text-placeholder)]">No property matches “{search}”.</li>
              )}
            </ul>
          </div>

          <button
            type="button"
            onClick={() => {
              close();
              onGo("manage-pg");
            }}
            className="flex h-[36px] items-center gap-[8px] rounded-[var(--ds-radius-sm)] px-[8px] text-[14px] font-medium leading-[20px] text-[color:var(--ds-text-secondary)] transition-colors duration-150 hover:bg-[var(--ds-bg-surface-hover)] hover:text-[color:var(--ds-text-default)]"
          >
            <DsIcon src={PlusIcon} size={16} />
            Add property
          </button>
        </div>
      )}
    </DsPopover>
  );
}

HostelSwitcher.propTypes = {
  planName: PropTypes.string,
  onGo: PropTypes.func.isRequired,
};

export default HostelSwitcher;
