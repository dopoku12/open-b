import {
  Alert,
  AlertDescription,
  AlertIcon,
  Badge,
  Box,
  Button,
  Flex,
  Heading,
  Spinner,
  Text,
} from '@chakra-ui/react';
import { useEffect, useMemo, useRef, useState } from 'react';

import type { CrimeMapPoint, CrimeMapResponse } from '../Types/Gettypes';
import CallContextPanel from '../components/CallContextPanel';
import CrimeDataTable from '../components/CrimeDataTable';
import MapComponent from '../components/MapComponent';
import { apiUrl, useGet } from '../hooks/useGet';

const EMPTY_MAP_DATA: CrimeMapResponse = {
  items: [],
  hotspots: [],
  total: 0,
  sampleLimit: 2000,
  filters: { crimeTypes: [], years: [] },
};

const CrimeStats = () => {
  const [crimeType, setCrimeType] = useState('');
  const [year, setYear] = useState('');
  const [selectedCrime, setSelectedCrime] = useState<CrimeMapPoint | null>(null);
  const [viewMode, setViewMode] = useState<'heatmap' | 'incidents'>('heatmap');
  const mapRef = useRef<HTMLDivElement>(null);

  const mapUrl = useMemo(() => {
    const params = new URLSearchParams();
    if (crimeType) params.set('crimeType', crimeType);
    if (year) params.set('year', year);
    const query = params.toString();
    return `${apiUrl('crime/map')}${query ? `?${query}` : ''}`;
  }, [crimeType, year]);

  const { data, isLoading, error, reload } = useGet<CrimeMapResponse>(
    mapUrl,
    EMPTY_MAP_DATA,
  );

  useEffect(() => {
    if (selectedCrime) {
      mapRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  }, [selectedCrime]);

  const selectCrime = (crime: CrimeMapPoint) => {
    setSelectedCrime(crime);
    if (crime.Description) setCrimeType(crime.Description);
    if (crime.CrimeDate) setYear(crime.CrimeDate.slice(0, 4));
  };

  return (
    <Box as="main" maxW="1440px" mx="auto" px={{ base: 0, md: 2 }} py={{ base: 6, md: 10 }}>
      <CrimeDataTable
        title="Crime data"
        onSelectCrime={selectCrime}
        selectedCrimeId={selectedCrime?.CCNumber ?? null}
        crimeType={crimeType}
        year={year}
        crimeTypes={data.filters.crimeTypes}
        years={data.filters.years}
        onCrimeTypeChange={(value) => {
          setCrimeType(value);
          setSelectedCrime(null);
        }}
        onYearChange={(value) => {
          setYear(value);
          setSelectedCrime(null);
        }}
      />

      <Box
        ref={mapRef}
        id="crime-map"
        bg="white"
        p={{ base: 4, md: 6 }}
        borderRadius="2xl"
        border="1px solid"
        borderColor="gray.100"
        boxShadow="sm"
        scrollMarginTop="24px"
      >
        <Flex justify="space-between" align={{ base: 'flex-start', md: 'center' }} gap={4} mb={4}>
          <Box>
            <Heading as="h2" size="md" color="gray.800">
              Crime hotspots
            </Heading>
            <Text color="gray.500" fontSize="sm" mt={1}>
              Filters apply to both the table and map. Density is grouped into map cells; brighter,
              larger cells contain more reported crimes.
            </Text>
          </Box>
          <Badge colorScheme="blue" variant="subtle" borderRadius="full" px={3} py={1}>
            {isLoading ? 'Updating map…' : `${data.total.toLocaleString()} mapped crimes`}
          </Badge>
        </Flex>

        <Flex align="center" gap={2} mb={4}>
          <Button
            size="sm"
            colorScheme={viewMode === 'heatmap' ? 'blue' : 'gray'}
            variant={viewMode === 'heatmap' ? 'solid' : 'outline'}
            onClick={() => setViewMode('heatmap')}
            aria-pressed={viewMode === 'heatmap'}
          >
            Density
          </Button>
          <Button
            size="sm"
            colorScheme={viewMode === 'incidents' ? 'blue' : 'gray'}
            variant={viewMode === 'incidents' ? 'solid' : 'outline'}
            onClick={() => setViewMode('incidents')}
            aria-pressed={viewMode === 'incidents'}
          >
            Individual incidents
          </Button>
          {selectedCrime && (
            <Button
              size="sm"
              variant="link"
              colorScheme="blue"
              ml="auto"
              onClick={() => setSelectedCrime(null)}
            >
              Clear selected crime
            </Button>
          )}
        </Flex>
        {viewMode === 'incidents' && (
          <Text color="gray.500" fontSize="xs" mb={3}>
            Showing up to {data.sampleLimit.toLocaleString()} of the most recent matching incidents.
          </Text>
        )}

        {error ? (
          <Alert status="error" borderRadius="md">
            <AlertIcon />
            <AlertDescription>{error}</AlertDescription>
            <Button variant="link" ml="auto" colorScheme="blue" onClick={reload}>
              Retry
            </Button>
          </Alert>
        ) : isLoading ? (
          <Flex justify="center" align="center" minH="240px">
            <Spinner color="blue.600" />
          </Flex>
        ) : data.total === 0 ? (
          <Text color="gray.600" py={10} textAlign="center">
            No mapped crimes match these filters.
          </Text>
        ) : (
          <>
            {viewMode === 'incidents' && data.items.length === 0 && (
              <Text color="gray.600" py={6} textAlign="center">
                No individual incidents are available in the recent sample; density data is still
                available.
              </Text>
            )}
            <MapComponent
              points={data.items}
              hotspots={data.hotspots}
              selectedCrime={selectedCrime}
              viewMode={viewMode}
              onSelectCrime={selectCrime}
            />
          </>
        )}
      </Box>

      {selectedCrime &&
        (selectedCrime.Neighborhood && selectedCrime.CrimeDate ? (
          <CallContextPanel crime={selectedCrime} />
        ) : (
          <Alert status="info" mt={6} borderRadius="md">
            <AlertIcon />
            <AlertDescription>
              This record has no neighborhood or UTC date, so related call context is unavailable.
            </AlertDescription>
          </Alert>
        ))}
    </Box>
  );
};

export default CrimeStats;
