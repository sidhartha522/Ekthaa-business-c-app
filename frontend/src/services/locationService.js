/**
 * Location Service - Handle device location access
 */
import { Geolocation } from '@capacitor/geolocation';

class LocationService {
  /**
   * Request location permissions
   */
  async requestPermissions() {
    try {
      const permission = await Geolocation.requestPermissions();
      return permission.location === 'granted';
    } catch (error) {
      console.error('Error requesting location permissions:', error);
      return false;
    }
  }

  /**
   * Check current permission status
   */
  async checkPermissions() {
    try {
      const permission = await Geolocation.checkPermissions();
      return permission.location === 'granted';
    } catch (error) {
      console.error('Error checking location permissions:', error);
      return false;
    }
  }

  /**
   * Get current location (latitude, longitude)
   */
  async getCurrentLocation() {
    try {
      // First, try to request permissions
      console.log('Requesting location permissions...');
      const permissionResult = await Geolocation.requestPermissions();
      console.log('Permission result:', permissionResult);
      
      // Check if permission was granted (handle both 'granted' and 'prompt')
      if (permissionResult.location === 'denied') {
        throw new Error('Location permission denied. Please enable location in your device settings.');
      }

      // Get current position
      console.log('Getting current position...');
      const position = await Geolocation.getCurrentPosition({
        enableHighAccuracy: true,
        timeout: 15000, // Increased timeout
        maximumAge: 0
      });
      
      console.log('Got position:', position);

      return {
        latitude: position.coords.latitude,
        longitude: position.coords.longitude,
        accuracy: position.coords.accuracy,
        timestamp: position.timestamp
      };
    } catch (error) {
      console.error('Error getting current location:', error);
      
      // Provide more specific error messages
      if (error.message.includes('permission')) {
        throw new Error('Location permission denied. Please enable location in your device settings.');
      } else if (error.message.includes('timeout')) {
        throw new Error('Location request timed out. Please make sure GPS is enabled and try again.');
      } else if (error.message.includes('unavailable')) {
        throw new Error('Location service is unavailable. Please enable GPS in your device settings.');
      } else {
        throw new Error(error.message || 'Failed to get location. Please check your device settings.');
      }
    }
  }

  /**
   * Watch location changes (for continuous tracking)
   */
  watchPosition(callback) {
    return Geolocation.watchPosition(
      {
        enableHighAccuracy: true,
        timeout: 10000,
        maximumAge: 0
      },
      (position, err) => {
        if (err) {
          console.error('Error watching position:', err);
          callback(null, err);
        } else {
          callback({
            latitude: position.coords.latitude,
            longitude: position.coords.longitude,
            accuracy: position.coords.accuracy,
            timestamp: position.timestamp
          });
        }
      }
    );
  }

  /**
   * Clear location watch
   */
  async clearWatch(watchId) {
    try {
      await Geolocation.clearWatch({ id: watchId });
    } catch (error) {
      console.error('Error clearing watch:', error);
    }
  }
}

export default new LocationService();
