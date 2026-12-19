"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import {
  MapContainer,
  Marker,
  TileLayer,
  useMap,
  useMapEvents,
} from "react-leaflet";
import { divIcon } from "leaflet";
import type { OnlineOrderDraft } from "@/types/bakery";
import { OUTLET_CONFIG } from "@/config/outlet";
import "leaflet/dist/leaflet.css";

type DeliveryLocation = Pick<
  OnlineOrderDraft,
  "latitude" | "longitude" | "distanceKm"
>;

interface DeliveryMapPickerProps {
  address: string;
  latitude: number | null;
  longitude: number | null;
  distanceKm: number | null;
  onAddressChange: (address: string) => void;
  onLocationChange: (location: DeliveryLocation) => void;
}

interface NominatimResult {
  lat: string;
  lon: string;
  display_name?: string;
}

function getDistanceKm(latitude: number, longitude: number): number {
  const radians = (degrees: number) => (degrees * Math.PI) / 180;
  const earthRadiusKm = 6371;
  const latitudeDelta = radians(latitude - OUTLET_CONFIG.location.latitude);
  const longitudeDelta = radians(longitude - OUTLET_CONFIG.location.longitude);
  const haversine =
    Math.sin(latitudeDelta / 2) ** 2 +
    Math.cos(radians(OUTLET_CONFIG.location.latitude)) *
      Math.cos(radians(latitude)) *
      Math.sin(longitudeDelta / 2) ** 2;
  const distance =
    2 * earthRadiusKm * Math.asin(Math.sqrt(Math.min(1, haversine)));

  return Math.round(distance * 10) / 10;
}

function MapClickHandler({
  onSelect,
}: {
  onSelect: (latitude: number, longitude: number) => void;
}) {
  useMapEvents({
    click(event) {
      onSelect(event.latlng.lat, event.latlng.lng);
    },
  });
  return null;
}

function MapCenterUpdater({ center }: { center: [number, number] }) {
  const map = useMap();

  useEffect(() => {
    map.setView(center);
  }, [center, map]);

  return null;
}

export default function DeliveryMapPicker({
  address,
  latitude,
  longitude,
  distanceKm,
  onAddressChange,
  onLocationChange,
}: DeliveryMapPickerProps) {
  const [isLocating, setIsLocating] = useState(false);
  const [isSearching, setIsSearching] = useState(false);
  const [isReverseGeocoding, setIsReverseGeocoding] = useState(false);
  const [locationError, setLocationError] = useState<string | null>(null);
  const addressRef = useRef(address);
  const lookupIdRef = useRef(0);
  const lastNominatimRequestAtRef = useRef(0);
  const nominatimQueueRef = useRef(Promise.resolve());
  useEffect(() => {
    addressRef.current = address;
  }, [address]);
  const pinIcon = useMemo(
    () =>
      divIcon({
        className: "",
        html: '<svg xmlns="http://www.w3.org/2000/svg" width="38" height="48" viewBox="0 0 38 48"><path d="M19 1C9.1 1 1 9.1 1 19c0 13 18 28 18 28s18-15 18-28C37 9.1 28.9 1 19 1Z" fill="#b85c38" stroke="#26211f" stroke-width="2"/><circle cx="19" cy="19" r="6" fill="#fffaf4"/></svg>',
        iconSize: [38, 48],
        iconAnchor: [19, 47],
      }),
    []
  );
  const hasLocation = latitude !== null && longitude !== null;
  const center = useMemo<[number, number]>(
    () =>
      hasLocation
        ? [latitude, longitude]
        : [OUTLET_CONFIG.location.latitude, OUTLET_CONFIG.location.longitude],
    [hasLocation, latitude, longitude]
  );

  async function requestNominatim<T>(
    url: URL,
    requestId: number
  ): Promise<T | null> {
    const request = nominatimQueueRef.current.then(async () => {
      if (requestId !== lookupIdRef.current) return null;

      const delay =
        1000 -
        (Date.now() - lastNominatimRequestAtRef.current);
      if (delay > 0) {
        await new Promise((resolve) => setTimeout(resolve, delay));
      }
      if (requestId !== lookupIdRef.current) return null;

      lastNominatimRequestAtRef.current = Date.now();
      const response = await fetch(url, {
        headers: { Accept: "application/json" },
        cache: "no-store",
        referrerPolicy: "strict-origin-when-cross-origin",
      });
      if (!response.ok) {
        throw new Error(
          response.status === 429
            ? "Pencarian terlalu sering. Tunggu sebentar lalu coba lagi."
            : `Layanan pencarian alamat gagal (${response.status}).`
        );
      }
      return (await response.json()) as T;
    });

    nominatimQueueRef.current = request.then(
      () => undefined,
      () => undefined
    );
    return request;
  }

  const reverseGeocode = async (
    nextLatitude: number,
    nextLongitude: number,
    requestId: number
  ) => {
    const url = new URL("https://nominatim.openstreetmap.org/reverse");
    url.searchParams.set("lat", String(nextLatitude));
    url.searchParams.set("lon", String(nextLongitude));
    url.searchParams.set("format", "jsonv2");
    url.searchParams.set("accept-language", "id");
    url.searchParams.set("addressdetails", "1");

    try {
      const result = await requestNominatim<NominatimResult>(url, requestId);
      if (requestId !== lookupIdRef.current || !result) return;
      if (!result.display_name) {
        throw new Error("Alamat untuk titik ini tidak ditemukan.");
      }
      if (!addressRef.current.trim()) {
        addressRef.current = result.display_name;
        onAddressChange(result.display_name);
      }
      setLocationError(null);
    } catch (error) {
      if (requestId === lookupIdRef.current) {
        setLocationError(
          error instanceof Error
            ? error.message
            : "Gagal mencari alamat dari titik peta."
        );
      }
    } finally {
      if (requestId === lookupIdRef.current) setIsReverseGeocoding(false);
    }
  };

  const selectLocation = (
    nextLatitude: number,
    nextLongitude: number,
    shouldReverseGeocode = true
  ) => {
    const requestId = ++lookupIdRef.current;
    onLocationChange({
      latitude: nextLatitude,
      longitude: nextLongitude,
      distanceKm: getDistanceKm(nextLatitude, nextLongitude),
    });
    setLocationError(null);
    setIsSearching(false);
    setIsReverseGeocoding(false);

    if (shouldReverseGeocode && !addressRef.current.trim()) {
      setIsReverseGeocoding(true);
      void reverseGeocode(nextLatitude, nextLongitude, requestId);
    }
  };

  const updateAddress = (nextAddress: string) => {
    addressRef.current = nextAddress;
    lookupIdRef.current += 1;
    setIsSearching(false);
    setIsReverseGeocoding(false);
    setLocationError(null);
    onAddressChange(nextAddress);
  };

  const searchAddress = async () => {
    const query = address.trim();
    if (!query) return;

    const requestId = ++lookupIdRef.current;
    const url = new URL("https://nominatim.openstreetmap.org/search");
    url.searchParams.set("q", query);
    url.searchParams.set("format", "jsonv2");
    url.searchParams.set("limit", "1");
    url.searchParams.set("accept-language", "id");
    url.searchParams.set("addressdetails", "1");

    setIsSearching(true);
    setIsReverseGeocoding(false);
    setLocationError(null);
    try {
      const results = await requestNominatim<NominatimResult[]>(url, requestId);
      if (requestId !== lookupIdRef.current || !results) return;
      const result = results[0];
      if (!result) {
        throw new Error("Alamat tidak ditemukan. Coba tambahkan kota atau kode pos.");
      }

      const nextLatitude = Number(result.lat);
      const nextLongitude = Number(result.lon);
      if (!Number.isFinite(nextLatitude) || !Number.isFinite(nextLongitude)) {
        throw new Error("Layanan pencarian mengembalikan koordinat yang tidak valid.");
      }
      selectLocation(nextLatitude, nextLongitude, false);
    } catch (error) {
      if (requestId === lookupIdRef.current) {
        setLocationError(
          error instanceof Error ? error.message : "Gagal mencari alamat."
        );
      }
    } finally {
      if (requestId === lookupIdRef.current) setIsSearching(false);
    }
  };

  const useMyLocation = () => {
    if (!navigator.geolocation) {
      setLocationError("Browser ini tidak mendukung akses lokasi.");
      return;
    }

    setIsLocating(true);
    setLocationError(null);
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => {
        selectLocation(coords.latitude, coords.longitude);
        setIsLocating(false);
      },
      (error) => {
        setLocationError(
          error.code === error.PERMISSION_DENIED
            ? "Izin lokasi ditolak. Pilih titik pengantaran langsung pada peta."
            : "Lokasi tidak berhasil didapatkan. Coba pilih titik pada peta."
        );
        setIsLocating(false);
      },
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 60000 }
    );
  };

  return (
    <div className="grid gap-2">
      <button
        type="button"
        onClick={useMyLocation}
        disabled={isLocating}
        className="w-fit min-h-[40px] px-3 py-2 rounded-full border-2 border-[var(--bakery-ink)] bg-[var(--bakery-surface)] text-sm font-semibold text-[var(--bakery-ink)] disabled:opacity-60"
      >
        {isLocating ? "Mencari lokasi..." : "Gunakan lokasi saya"}
      </button>

      <div className="grid gap-2">
        <label htmlFor="on-alamat" className="block text-xs font-semibold">
          Alamat lengkap pengantaran
        </label>
        <textarea
          id="on-alamat"
          rows={3}
          className="w-full px-3.5 py-2.5 rounded-xl border-2 border-[var(--bakery-ink)] bg-[var(--bakery-surface)] text-[var(--bakery-ink)] text-sm"
          value={address}
          onChange={(event) => updateAddress(event.target.value)}
          placeholder="Tulis alamat lengkap"
        />
        <button
          type="button"
          onClick={() => void searchAddress()}
          disabled={!address.trim() || isSearching}
          className="w-fit min-h-[40px] px-3 py-2 rounded-full border-2 border-[var(--bakery-ink)] bg-[var(--bakery-surface)] text-sm font-semibold text-[var(--bakery-ink)] disabled:opacity-60"
        >
          {isSearching ? "Mencari alamat..." : "Cari di peta"}
        </button>
        <p className="m-0 text-xs text-[var(--bakery-muted)]">
          Alamat dikirim ke Nominatim/OpenStreetMap saat pencarian.
        </p>
      </div>

      <MapContainer
        center={center}
        zoom={14}
        scrollWheelZoom
        className="h-[280px] w-full rounded-xl border-2 border-[var(--bakery-ink)] z-0"
      >
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />
        <MapClickHandler onSelect={selectLocation} />
        <MapCenterUpdater center={center} />
        {hasLocation && (
          <Marker
            position={center}
            icon={pinIcon}
            draggable
            bubblingMouseEvents={false}
            eventHandlers={{
              dragend(event) {
                const point = event.target.getLatLng();
                selectLocation(point.lat, point.lng);
              },
            }}
          />
        )}
      </MapContainer>

      <p className="m-0 text-xs text-[var(--bakery-muted)]">
        Ketuk peta atau geser pin untuk menentukan alamat pengantaran.
        {distanceKm !== null
          ? ` Jarak garis lurus perkiraan: ${distanceKm.toFixed(1)} km.`
          : ""}
      </p>
      {(isSearching || isReverseGeocoding) && (
        <p role="status" className="m-0 text-xs text-[var(--bakery-muted)]">
          {isSearching
            ? "Sedang mencari alamat di peta..."
            : "Sedang mencari alamat dari lokasi pin..."}
        </p>
      )}
      {locationError && (
        <p role="alert" className="m-0 text-xs text-[var(--bakery-danger-ink)]">
          {locationError}
        </p>
      )}
    </div>
  );
}
