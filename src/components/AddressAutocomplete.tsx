import { useState, useEffect, useRef } from 'react';
import { FaMapMarkerAlt, FaSpinner } from 'react-icons/fa';
import { searchAddress, AddressSuggestion } from '../services/geocoding';
import { USE_MAPS_API } from '../config/integrations';
import * as googleMaps from '../services/googleMaps';

interface AddressAutocompleteProps {
  label: string;
  placeholder: string;
  onSelectAddress: (address: string, lat: number, lng: number) => void;
  value?: string;
}

export function AddressAutocomplete({
  label,
  placeholder,
  onSelectAddress,
  value = ''
}: AddressAutocompleteProps) {
  const [input, setInput] = useState(value);
  const [suggestions, setSuggestions] = useState<AddressSuggestion[]>([]);
  const [loading, setLoading] = useState(false);
  const [showDropdown, setShowDropdown] = useState(false);
  const [sessionToken, setSessionToken] = useState<string | undefined>(undefined);
  const skipSearchRef = useRef(false);  // Prevent re-opening dropdown after selection

  // Extract clean address from Nominatim's display_name
  const cleanAddress = (fullName: string): string => {
    // Nominatim format includes full hierarchy; extract just street, city, state, postcode
    const parts = fullName.split(',').map((p) => p.trim());
    
    if (parts.length >= 2) {
      // First part is usually street, second is city or neighborhood
      const street = parts[0];
      const city = parts[1];
      // Look for postcode pattern (5 digits - 3 digits)
      const postcode = parts.find((p) => p.match(/^\d{5}-?\d{3}$/));
      
      const result = [street, city];
      if (postcode && !result.includes(postcode)) {
        result.push(postcode);
      }
      return result.join(', ');
    }
    return fullName;
  };

  const handleFocus = () => {
    try {
      const id = (crypto && (crypto as any).randomUUID) ? (crypto as any).randomUUID() : String(Date.now());
      setSessionToken(id);
    } catch {
      setSessionToken(String(Date.now()));
    }
  };

  useEffect(() => {
    // Skip search if we just selected an address
    if (skipSearchRef.current) {
      skipSearchRef.current = false;
      return;
    }

    const timer = setTimeout(async () => {
      if (input.length >= 3) {
        setLoading(true);
        const results = await searchAddress(input);
        setSuggestions(results);
        setShowDropdown(true);
        setLoading(false);
      } else {
        setSuggestions([]);
        setShowDropdown(false);
      }
    }, 500);

    return () => clearTimeout(timer);
  }, [input]);

  // Keep internal input in sync when parent changes `value` (e.g., reverse geocode)
  useEffect(() => {
    setInput(value);
    // close dropdown when value is programmatically set
    setShowDropdown(false);
  }, [value]);

  const handleSelect = async (suggestion: AddressSuggestion) => {
    skipSearchRef.current = true;  // Prevent re-opening dropdown after selection
    const cleanedAddress = cleanAddress(suggestion.display_name);
    setSuggestions([]);
    setShowDropdown(false);
    setInput(cleanedAddress);

    // If Nominatim provided lat/lon use them
    if (suggestion.lat && suggestion.lon) {
      onSelectAddress(cleanedAddress, parseFloat(suggestion.lat), parseFloat(suggestion.lon));
      return;
    }

    // If using Google Places, fetch place details to get coords
    if (USE_MAPS_API && suggestion.place_id) {
      const details = await googleMaps.placeDetails(suggestion.place_id, sessionToken);
      if (details) {
        onSelectAddress(details.address || cleanedAddress, details.lat, details.lng);
        // reset session token (consumed)
        setSessionToken(undefined);
        return;
      }
    }

    // Fallback: call geocodeAddress (Nominatim) to attempt resolving
    const geo = await import('../services/geocoding').then((m) => m.geocodeAddress(cleanedAddress));
    if (geo) {
      onSelectAddress(cleanedAddress, geo.lat, geo.lng);
      return;
    }

    // Last resort: return zeros
    onSelectAddress(cleanedAddress, 0, 0);
  };

  return (
    <div className="relative">
      <label className="block text-sm font-bold text-slate-700 mb-2">{label}</label>

      <div className="relative">
        <FaMapMarkerAlt className="absolute left-3 top-1/2 -translate-y-1/2 text-primary w-4 h-4" />

        <input
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onFocus={handleFocus}
          placeholder={placeholder}
          className="w-full pl-10 pr-10 py-3 border-2 border-slate-200 rounded-xl focus:border-primary focus:outline-none"
        />

        {loading && (
          <FaSpinner className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 w-4 h-4 animate-spin" />
        )}
      </div>

      {showDropdown && suggestions.length > 0 && (
        <div className="absolute z-50 w-full mt-2 bg-white rounded-xl shadow-lg border-2 border-slate-200 max-h-60 overflow-y-auto">
          {suggestions.map((suggestion) => (
            <button
              key={suggestion.place_id}
              onClick={() => handleSelect(suggestion)}
              className="w-full px-4 py-3 text-left hover:bg-slate-50 transition-colors border-b border-slate-100 last:border-b-0"
            >
              <div className="flex items-start gap-2">
                <FaMapMarkerAlt className="text-primary w-4 h-4 mt-1 shrink-0" />
                <span className="text-sm text-slate-700">{suggestion.display_name}</span>
              </div>
            </button>
          ))}
        </div>
      )}

      {showDropdown && suggestions.length === 0 && !loading && input.length >= 3 && (
        <div className="absolute z-50 w-full mt-2 bg-white rounded-xl shadow-lg border-2 border-slate-200 px-4 py-3">
          <p className="text-sm text-slate-500">Nenhum endereço encontrado</p>
        </div>
      )}
    </div>
  );
}
