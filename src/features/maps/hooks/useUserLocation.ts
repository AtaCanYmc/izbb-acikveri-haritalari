import {useCallback, useEffect, useState} from 'react';

const readCurrentPosition = () =>
    new Promise<[number, number] | null>((resolve) => {
        if (typeof navigator === 'undefined' || !('geolocation' in navigator)) {
            resolve(null);
            return;
        }
        navigator.geolocation.getCurrentPosition(
            (position) => resolve([position.coords.latitude, position.coords.longitude]),
            () => resolve(null),
            {enableHighAccuracy: false, timeout: 10_000, maximumAge: 60_000},
        );
    });

/**
 * Reads the browser position once on mount and on demand. Shared by the raster
 * and vector map views so both can show the user and feed the nearby filter.
 */
export const useUserLocation = (onChange?: (location: [number, number]) => void) => {
    const [userLocation, setUserLocation] = useState<[number, number] | null>(null);

    useEffect(() => {
        let isActive = true;
        // Geolocation errors are surfaced by useLocationPermission.
        void readCurrentPosition().then((location) => {
            if (isActive && location) {
                setUserLocation(location);
            }
        });
        return () => {
            isActive = false;
        };
    }, []);

    useEffect(() => {
        if (userLocation && onChange) {
            onChange(userLocation);
        }
    }, [userLocation, onChange]);

    const requestLocation = useCallback(async () => {
        const location = await readCurrentPosition();
        if (location) {
            setUserLocation(location);
        }
        return location;
    }, []);

    return {userLocation, requestLocation};
};
