import { useState, useEffect } from 'react';
import * as Location from 'expo-location';
import { showMessage } from 'react-native-flash-message';

export const useLocation = () => {
  const [location, setLocation] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const getCurrentLocation = async () => {
    try {
      setLoading(true);
      setError(null);

      // Request permission
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== 'granted') {
        throw new Error('Quyền truy cập vị trí bị từ chối');
      }

      // Get current position
      const currentLocation = await Location.getCurrentPositionAsync({
        accuracy: Location.Accuracy.Balanced,
      });

      const { latitude, longitude } = currentLocation.coords;
      
      // Reverse geocoding to get address
      const reverseGeocode = await Location.reverseGeocodeAsync({
        latitude,
        longitude,
      });

      const address = reverseGeocode[0];
      const locationData = {
        latitude,
        longitude,
        address: {
          street: address?.street || '',
          city: address?.city || address?.subAdministrativeArea || '',
          district: address?.district || address?.subLocality || '',
          country: address?.country || 'Vietnam'
        },
        fullAddress: `${address?.street || ''}, ${address?.district || ''}, ${address?.city || ''}`.replace(/^,\s*|,\s*$/g, '')
      };

      setLocation(locationData);
      return locationData;
    } catch (err) {
      setError(err.message);
      showMessage({
        message: 'Lỗi vị trí',
        description: err.message,
        type: 'warning',
      });
      return null;
    } finally {
      setLoading(false);
    }
  };

  const searchLocation = async (query) => {
    try {
      setLoading(true);
      setError(null);

      const geocode = await Location.geocodeAsync(query);
      if (geocode.length === 0) {
        throw new Error('Không tìm thấy địa điểm');
      }

      const { latitude, longitude } = geocode[0];
      
      // Get detailed address
      const reverseGeocode = await Location.reverseGeocodeAsync({
        latitude,
        longitude,
      });

      const address = reverseGeocode[0];
      const locationData = {
        latitude,
        longitude,
        address: {
          street: address?.street || '',
          city: address?.city || address?.subAdministrativeArea || '',
          district: address?.district || address?.subLocality || '',
          country: address?.country || 'Vietnam'
        },
        fullAddress: `${address?.street || ''}, ${address?.district || ''}, ${address?.city || ''}`.replace(/^,\s*|,\s*$/g, '')
      };

      setLocation(locationData);
      return locationData;
    } catch (err) {
      setError(err.message);
      showMessage({
        message: 'Lỗi tìm kiếm',
        description: err.message,
        type: 'warning',
      });
      return null;
    } finally {
      setLoading(false);
    }
  };

  const calculateDistance = (lat1, lon1, lat2, lon2) => {
    const R = 6371; // Earth's radius in km
    const dLat = deg2rad(lat2 - lat1);
    const dLon = deg2rad(lon2 - lon1);
    const a = 
      Math.sin(dLat/2) * Math.sin(dLat/2) +
      Math.cos(deg2rad(lat1)) * Math.cos(deg2rad(lat2)) * 
      Math.sin(dLon/2) * Math.sin(dLon/2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a));
    return R * c;
  };

  const deg2rad = (deg) => {
    return deg * (Math.PI/180);
  };

  const getDistanceToJob = (job) => {
    if (!location || !job.location?.coordinates) {
      return null;
    }

    return calculateDistance(
      location.latitude,
      location.longitude,
      job.location.coordinates.lat,
      job.location.coordinates.lng
    );
  };

  return {
    location,
    loading,
    error,
    getCurrentLocation,
    searchLocation,
    calculateDistance,
    getDistanceToJob
  };
};