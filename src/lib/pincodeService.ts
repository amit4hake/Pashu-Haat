import type { PincodeLookupResult } from '../types/livestock';

const PINCODE_REGEX = /^[1-9][0-9]{5}$/;

const CACHE = new Map<string, PincodeLookupResult>();

// Offline fallback directory for major agricultural & metro hubs in India
const FALLBACK_PINCODES: Record<string, { postOffices: string[]; district: string; state: string }> = {
  '110001': { postOffices: ['Connaught Place S.O', 'Parliament Street H.O', 'Sansad Marg S.O'], district: 'New Delhi', state: 'Delhi' },
  '124001': { postOffices: ['Rohtak H.O', 'Model Town Rohtak S.O', 'Civil Lines Rohtak'], district: 'Rohtak', state: 'Haryana' },
  '132001': { postOffices: ['Karnal H.O', 'NDRI Campus S.O', 'Model Town Karnal'], district: 'Karnal', state: 'Haryana' },
  '160001': { postOffices: ['Chandigarh Sector 1', 'High Court Chandigarh S.O'], district: 'Chandigarh', state: 'Chandigarh' },
  '206001': { postOffices: ['Etawah H.O', 'Civil Lines Etawah S.O', 'Friends Colony Etawah'], district: 'Etawah', state: 'Uttar Pradesh' },
  '208001': { postOffices: ['Kanpur H.O', 'Mall Road Kanpur S.O'], district: 'Kanpur Nagar', state: 'Uttar Pradesh' },
  '226001': { postOffices: ['Lucknow G.P.O', 'Hazratganj S.O', 'Lalbagh S.O'], district: 'Lucknow', state: 'Uttar Pradesh' },
  '250001': { postOffices: ['Meerut Cantt H.O', 'Begum Bridge S.O'], district: 'Meerut', state: 'Uttar Pradesh' },
  '282001': { postOffices: ['Agra H.O', 'Tajganj S.O', 'Sadar Bazar Agra'], district: 'Agra', state: 'Uttar Pradesh' },
  '302001': { postOffices: ['Jaipur G.P.O', 'MI Road S.O', 'Johari Bazar S.O'], district: 'Jaipur', state: 'Rajasthan' },
  '305001': { postOffices: ['Ajmer H.O', 'Civil Lines Ajmer S.O', 'Pushkar Road'], district: 'Ajmer', state: 'Rajasthan' },
  '306401': { postOffices: ['Pali Marwar H.O', 'Industrial Area Pali S.O'], district: 'Pali', state: 'Rajasthan' },
  '313001': { postOffices: ['Udaipur H.O', 'Fatehpura S.O', 'Chetak Circle'], district: 'Udaipur', state: 'Rajasthan' },
  '334001': { postOffices: ['Bikaner H.O', 'Kote Gate S.O', 'NRCC Bikaner'], district: 'Bikaner', state: 'Rajasthan' },
  '342001': { postOffices: ['Jodhpur H.O', 'Sardarpura S.O', 'Ratanada S.O'], district: 'Jodhpur', state: 'Rajasthan' },
  '360001': { postOffices: ['Rajkot H.O', 'Race Course Rajkot S.O'], district: 'Rajkot', state: 'Gujarat' },
  '362001': { postOffices: ['Junagadh H.O', 'Girnar Road S.O', 'Talav Gate'], district: 'Junagadh', state: 'Gujarat' },
  '364001': { postOffices: ['Bhavnagar H.O', 'Takhteshwar S.O'], district: 'Bhavnagar', state: 'Gujarat' },
  '380001': { postOffices: ['Ahmedabad G.P.O', 'Lal Darwaja S.O', 'Navrangpura'], district: 'Ahmedabad', state: 'Gujarat' },
  '400001': { postOffices: ['Mumbai G.P.O', 'Fort Market S.O', 'Ballard Estate'], district: 'Mumbai', state: 'Maharashtra' },
  '411001': { postOffices: ['Pune H.O', 'Camp Pune S.O', 'Bund Garden'], district: 'Pune', state: 'Maharashtra' },
  '462001': { postOffices: ['Bhopal G.P.O', 'New Market Bhopal S.O'], district: 'Bhopal', state: 'Madhya Pradesh' },
  '500001': { postOffices: ['Hyderabad G.P.O', 'Abids S.O', 'Nampally'], district: 'Hyderabad', state: 'Telangana' },
  '523001': { postOffices: ['Ongole H.O', 'Trunk Road Ongole S.O'], district: 'Prakasam', state: 'Andhra Pradesh' },
  '560001': { postOffices: ['Bengaluru G.P.O', 'Vidhana Soudha S.O', 'MG Road'], district: 'Bengaluru Urban', state: 'Karnataka' },
  '600001': { postOffices: ['Chennai G.P.O', 'Parrys S.O', 'George Town'], district: 'Chennai', state: 'Tamil Nadu' },
  '700001': { postOffices: ['Kolkata G.P.O', 'BBD Bagh S.O', 'Esplanade'], district: 'Kolkata', state: 'West Bengal' },
  '800001': { postOffices: ['Patna G.P.O', 'Bankipore S.O', 'Kankarbagh'], district: 'Patna', state: 'Bihar' },
};

function inferStateFromPrefix(pin: string): string {
  const two = Number(pin.slice(0, 2));
  if (two === 11) return 'Delhi';
  if (two >= 12 && two <= 13) return 'Haryana';
  if (two >= 14 && two <= 16) return 'Punjab';
  if (two === 17) return 'Himachal Pradesh';
  if (two >= 18 && two <= 19) return 'Jammu & Kashmir';
  if (two >= 20 && two <= 28) return 'Uttar Pradesh';
  if (two >= 30 && two <= 34) return 'Rajasthan';
  if (two >= 36 && two <= 39) return 'Gujarat';
  if (two >= 40 && two <= 44) return 'Maharashtra';
  if (two >= 45 && two <= 48) return 'Madhya Pradesh';
  if (two === 49) return 'Chhattisgarh';
  if (two === 50) return 'Telangana';
  if (two >= 51 && two <= 53) return 'Andhra Pradesh';
  if (two >= 56 && two <= 59) return 'Karnataka';
  if (two >= 60 && two <= 64) return 'Tamil Nadu';
  if (two >= 67 && two <= 69) return 'Kerala';
  if (two >= 70 && two <= 74) return 'West Bengal';
  if (two >= 75 && two <= 77) return 'Odisha';
  if (two === 78) return 'Assam';
  if (two >= 80 && two <= 85) return 'Bihar';
  return 'India';
}

export function isValidIndianPincode(pin: string): boolean {
  return PINCODE_REGEX.test(pin.trim());
}

export async function lookupIndianPincode(rawPin: string): Promise<PincodeLookupResult> {
  const pin = rawPin.trim();
  if (!PINCODE_REGEX.test(pin)) {
    return {
      status: 'error',
      postOffices: [],
      district: '',
      state: '',
      country: 'India',
      source: 'directory',
      message: 'Enter a valid 6-digit Indian PIN code (e.g., 302001).',
    };
  }

  const cached = CACHE.get(pin);
  if (cached) {
    return cached;
  }

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 4500);

  try {
    const response = await fetch(`https://api.postalpincode.in/pincode/${pin}`, {
      signal: controller.signal,
    });
    clearTimeout(timer);

    if (response.ok) {
      const payload = (await response.json()) as Array<{
        Status?: string;
        Message?: string;
        PostOffice?: Array<{
          Name?: string;
          District?: string;
          State?: string;
          Country?: string;
        }> | null;
      }>;

      const entry = payload?.[0];
      if (entry?.Status === 'Success' && Array.isArray(entry.PostOffice) && entry.PostOffice.length > 0) {
        const postOffices = Array.from(
          new Set(
            entry.PostOffice.map((po) => (po.Name || '').trim()).filter((name) => name.length > 0),
          ),
        );
        const primary = entry.PostOffice[0];
        const result: PincodeLookupResult = {
          status: 'success',
          postOffices: postOffices.length > 0 ? postOffices : [`PIN ${pin} S.O`],
          district: (primary.District || '').trim(),
          state: (primary.State || '').trim(),
          country: (primary.Country || 'India').trim(),
          source: 'india-post',
        };
        CACHE.set(pin, result);
        return result;
      }

      if (entry?.Status === 'Error') {
        return {
          status: 'error',
          postOffices: [],
          district: '',
          state: '',
          country: 'India',
          source: 'india-post',
          message: `No post office found for PIN ${pin}. Please verify the digits.`,
        };
      }
    }
  } catch {
    clearTimeout(timer);
  }

  const fallback = FALLBACK_PINCODES[pin];
  if (fallback) {
    const result: PincodeLookupResult = {
      status: 'success',
      postOffices: fallback.postOffices,
      district: fallback.district,
      state: fallback.state,
      country: 'India',
      source: 'directory',
    };
    CACHE.set(pin, result);
    return result;
  }

  const inferredState = inferStateFromPrefix(pin);
  return {
    status: 'success',
    postOffices: [`PIN ${pin} Post Office`],
    district: '',
    state: inferredState === 'India' ? '' : inferredState,
    country: 'India',
    source: 'directory',
    message: 'State auto-detected from postal zone. Enter your district if needed.',
  };
}
