import type {MapPoint} from "../types/mapData.ts";
import {izmirOpenDataClient} from "./izmirOpenDataClient.ts";
import {
    adaptEczanePayload,
    adaptOnemliYerPayload,
    adaptOtoparkPayload,
    adaptVapurPayload,
    executeWithResilience,
} from "./mapDataAdapter.ts";

const loadWrappedPoints = async (
    prefix: string,
    loader: () => Promise<unknown>,
): Promise<MapPoint[]> => {
    return executeWithResilience(`loadWrappedPoints:${prefix}`, async () => {
        const response = await loader();
        return adaptOnemliYerPayload(prefix, response);
    });
};

export const loadDutyPharmacies = async (): Promise<MapPoint[]> => {
    return executeWithResilience('loadDutyPharmacies', async () => {
        const pharmacies = await izmirOpenDataClient.eczaneler.getNobetciList();
        return adaptEczanePayload(pharmacies);
    });
};

export const loadAllPharmacies = async (): Promise<MapPoint[]> => {
    return executeWithResilience('loadAllPharmacies', async () => {
        const pharmacies = await izmirOpenDataClient.eczaneler.getList();
        return adaptEczanePayload(pharmacies);
    });
};

export const loadParkingPoints = async (): Promise<MapPoint[]> => {
    return executeWithResilience('loadParkingPoints', async () => {
        const parkingList = await izmirOpenDataClient.otopark.getList();
        return adaptOtoparkPayload(parkingList);
    });
};

export const loadWifiPoints = async () => {
    return loadWrappedPoints('wizmirnet', () => izmirOpenDataClient.wizmirnet.getList());
};

export const loadEmergencyAssemblyPoints = async () => {
    return loadWrappedPoints('afet-toplanma', () => izmirOpenDataClient.afetler.getAcilDurumToplanmaAlanlari());
};

export const loadMarketPlaces = async () => {
    return loadWrappedPoints('pazar', () => izmirOpenDataClient.pazarlar.getList());
};

export const loadMunicipalServicePoints = async () => {
    return loadWrappedPoints('hizmet', () => izmirOpenDataClient.hizmet.getHizmetNoktaList());
};

export const loadHospitals = async () => {
    return loadWrappedPoints('hastane', () => izmirOpenDataClient.saglik.getHastanelerList());
};

export const loadFamilyHealthCenters = async () => {
    return loadWrappedPoints('asm', () => izmirOpenDataClient.saglik.getAileSagligiMerkezleriList());
};

export const loadVeterinaryClinics = async () => {
    return loadWrappedPoints('veteriner', () => izmirOpenDataClient.saglik.getVeterinerliklerList());
};

export const loadUniversities = async () => {
    return loadWrappedPoints('universite', () => izmirOpenDataClient.egitim.getUniversitelerList());
};

export const loadHighSchools = async () => {
    return loadWrappedPoints('lise', () => izmirOpenDataClient.egitim.getLiselerList());
};

export const loadKindergartens = async () => {
    return loadWrappedPoints('anaokulu', () => izmirOpenDataClient.egitim.getAnaokullarList());
};

export const loadTaxiStands = async () => {
    return loadWrappedPoints('taksi', () => izmirOpenDataClient.taksi.getDurakList());
};

export const loadTrainStations = async () => {
    return loadWrappedPoints('tren', () => izmirOpenDataClient.tren.getTrenGarlariList());
};

export const loadFerryPorts = async (): Promise<MapPoint[]> => {
    return executeWithResilience('loadFerryPorts', async () => {
        const iskeles = await izmirOpenDataClient.vapur.getIskeleList();
        return adaptVapurPayload(iskeles);
    });
};

export const loadMuhtarliklar = async () => {
    return loadWrappedPoints('muhtarlik', () => izmirOpenDataClient.muhtarliklar.getList());
};

export const loadBeaches = async () => {
    return loadWrappedPoints('plaj', () => izmirOpenDataClient.plaj.getPlajlarList());
};

export const loadBaths = async () => {
    return loadWrappedPoints('hamam', () => izmirOpenDataClient.plaj.getHamamlarList());
};

export const loadSpringResorts = async () => {
    return loadWrappedPoints('kaplicalar', () => izmirOpenDataClient.plaj.getKaplicalarList());
};

export const loadFairs = async () => {
    return loadWrappedPoints('fuar', () => izmirOpenDataClient.plaj.getFuarList());
};

export const loadLibraries = async () => {
    return loadWrappedPoints('kutuphane', () => izmirOpenDataClient.kutuphane.getKutuphanelerList());
};

export const loadCulturalCenters = async () => {
    return loadWrappedPoints('kultur', () => izmirOpenDataClient.kutuphane.getKulturMerkezleriList());
};

export const loadOperaAndBallet = async () => {
    return loadWrappedPoints('opera', () => izmirOpenDataClient.kutuphane.getOperaVeBaleList());
};

export const loadGalleriesAndHalls = async () => {
    return loadWrappedPoints('galeri', () => izmirOpenDataClient.kutuphane.getGaleriVeSalonlarList());
};

export const loadPhilharmonic = async () => {
    return loadWrappedPoints('senfoni', () => izmirOpenDataClient.kutuphane.getSenfoniOrkestrasiList());
};

export const loadCinemas = async () => {
    return loadWrappedPoints('sinema', () => izmirOpenDataClient.kutuphane.getSinemalarList());
};

export const loadTheaters = async () => {
    return loadWrappedPoints('tiyatro', () => izmirOpenDataClient.kutuphane.getTiyatrolarList());
};

export const loadMuseums = async () => {
    return loadWrappedPoints('muzeler', () => izmirOpenDataClient.kutuphane.getMuzelerList());
};

export const loadAncientCities = async () => {
    return loadWrappedPoints('antik-kent', () => izmirOpenDataClient.tarihi.getAntikKentlerList());
};

export const loadAncientCityStructures = async () => {
    return loadWrappedPoints('antik-yapı', () => izmirOpenDataClient.tarihi.getAntikKentYapilariList());
};

export const loadMansionsAndManors = async () => {
    return loadWrappedPoints('kosk-konak', () => izmirOpenDataClient.tarihi.getKoskVeKonaklarList());
};

export const loadTowersMonumentsStatues = async () => {
    return loadWrappedPoints('kule-anıt', () => izmirOpenDataClient.tarihi.getKuleAnitHeykellerList());
};

export const loadHistoricMarketAndCaravansaries = async () => {
    return loadWrappedPoints('carsi-han', () => izmirOpenDataClient.tarihi.getTarihiCarsiHanlarList());
};

export const loadHistoricWaterStructures = async () => {
    return loadWrappedPoints('su-yapı', () => izmirOpenDataClient.tarihi.getTarihiSuYapilariList());
};

export const loadHistoricStructures = async () => {
    return loadWrappedPoints('tarihi-yapı', () => izmirOpenDataClient.tarihi.getTarihiYapilarList());
};

// izmir-open-data-js v2.4.0 expanded service namespaces
export const loadBisimStations = async () => {
    return loadWrappedPoints('bisim', () => izmirOpenDataClient.bisim.getIstasyonList());
};

export const loadCitySquares = async () => {
    return loadWrappedPoints('meydan', () => izmirOpenDataClient.cografi.getMeydanlarList());
};

export const loadSportsHalls = async () => {
    return loadWrappedPoints('spor-salonu', () => izmirOpenDataClient.spor.getSporSalonlariList());
};

export const loadStadiums = async () => {
    return loadWrappedPoints('stadyum', () => izmirOpenDataClient.spor.getStadyumlarList());
};

export const loadFireStations = async () => {
    return loadWrappedPoints('itfaiye', () => izmirOpenDataClient.itfaiye.getGruplar());
};

export const loadBusTerminals = async () => {
    return loadWrappedPoints('terminal', () => izmirOpenDataClient.tren.getOtobusTerminalleriList());
};
