import {
  Alert,
  AlertDescription,
  Badge,
  Box,
  Button,
  Flex,
  FormControl,
  FormLabel,
  Select,
  SimpleGrid,
  Spinner,
  Table,
  Tbody,
  Td,
  Text,
  Th,
  Thead,
  Tr,
} from '@chakra-ui/react';
import { useMemo, useState } from 'react';

import type { CrimeMapPoint, CrimePageResponse, CrimeTableRecord } from '../Types/Gettypes';
import { apiUrl, useGet } from '../hooks/useGet';

type Props = {
  title: string;
  onSelectCrime: (crime: CrimeMapPoint) => void;
  selectedCrimeId: string | null;
  crimeType: string;
  year: string;
  crimeTypes: string[];
  years: number[];
  onCrimeTypeChange: (value: string) => void;
  onYearChange: (value: string) => void;
};

const rowOptions = [10, 20, 30, 40, 50] as const;
const defaultVisibleColumns = ['CrimeDateTime', 'Neighborhood', 'Description'];
const EMPTY_CRIME_PAGE: CrimePageResponse = { items: [], total: 0, limit: 10 };

const formatColumnLabel = (column: string) =>
  column
    .replace(/([a-z])([A-Z])/g, '$1 $2')
    .replace(/_/g, ' ')
    .replace(/^./, (character) => character.toUpperCase());

const toMapPoint = (record: CrimeTableRecord): CrimeMapPoint | null => {
  const latitude = Number(record.Latitude);
  const longitude = Number(record.Longitude);
  if (
    !record.CCNumber ||
    !Number.isFinite(latitude) ||
    !Number.isFinite(longitude) ||
    latitude < -90 ||
    latitude > 90 ||
    longitude < -180 ||
    longitude > 180 ||
    (latitude === 0 && longitude === 0)
  ) {
    return null;
  }

  return {
    CCNumber: String(record.CCNumber),
    CrimeDate: String(record.CrimeDate),
    CrimeDateTime: String(record.CrimeDateTime),
    Description: String(record.Description),
    Latitude: latitude,
    Longitude: longitude,
    Location: String(record.Location),
    Neighborhood: String(record.Neighborhood),
  };
};

const CrimeDataTable = ({
  title,
  onSelectCrime,
  selectedCrimeId,
  crimeType,
  year,
  crimeTypes,
  years,
  onCrimeTypeChange,
  onYearChange,
}: Props) => {
  const [rowsToShow, setRowsToShow] = useState<number>(10);
  const [visibleColumns, setVisibleColumns] = useState<string[]>(defaultVisibleColumns);
  const crimeUrl = useMemo(() => {
    const params = new URLSearchParams({ limit: String(rowsToShow) });
    if (crimeType) params.set('crimeType', crimeType);
    if (year) params.set('year', year);
    return `${apiUrl('crime')}?${params.toString()}`;
  }, [crimeType, rowsToShow, year]);
  const { data, isLoading, error, reload } = useGet<CrimePageResponse>(
    crimeUrl,
    EMPTY_CRIME_PAGE,
  );
  const headers = data.items.length > 0 ? Object.keys(data.items[0]) : [];

  const toggleColumn = (column: string) => {
    setVisibleColumns((current) =>
      current.includes(column)
        ? current.filter((visibleColumn) => visibleColumn !== column)
        : [...current, column],
    );
  };

  return (
    <Box
      bg="white"
      p={{ base: 4, md: 6 }}
      borderRadius="2xl"
      border="1px solid"
      borderColor="gray.100"
      boxShadow="sm"
      mb={6}
    >
      <Flex
        justify="space-between"
        align={{ base: 'flex-start', md: 'center' }}
        direction={{ base: 'column', md: 'row' }}
        gap={3}
        mb={5}
      >
        <Box>
          <Text as="h2" fontSize="xl" fontWeight="semibold" color="gray.800">
            {title}
          </Text>
          <Text color="gray.500" fontSize="sm" mt={1}>
            Filter by crime type and year, then choose the columns and number of records to display.
          </Text>
        </Box>
        <Badge colorScheme="brand" variant="subtle" borderRadius="full" px={3} py={1}>
          {data.total.toLocaleString()} records
        </Badge>
      </Flex>

      <SimpleGrid columns={{ base: 1, sm: 2, lg: 3 }} spacing={4} mb={4}>
        <FormControl maxW={{ base: 'full', sm: '260px' }}>
          <FormLabel fontSize="xs" fontWeight="semibold" color="gray.600" mb={1}>
            Crime type
          </FormLabel>
          <Select
            value={crimeType}
            onChange={(event) => onCrimeTypeChange(event.target.value)}
            size="sm"
            bg="white"
            borderColor="gray.200"
            focusBorderColor="brand.500"
          >
            <option value="">All crime types</option>
            {crimeTypes.map((option) => (
              <option key={option} value={option}>
                {option}
              </option>
            ))}
          </Select>
        </FormControl>
        <FormControl maxW={{ base: 'full', sm: '220px' }}>
          <FormLabel fontSize="xs" fontWeight="semibold" color="gray.600" mb={1}>
            Year
          </FormLabel>
          <Select
            value={year}
            onChange={(event) => onYearChange(event.target.value)}
            size="sm"
            bg="white"
            borderColor="gray.200"
            focusBorderColor="brand.500"
          >
            <option value="">All years</option>
            {years.map((option) => (
              <option key={option} value={option}>
                {option}
              </option>
            ))}
          </Select>
        </FormControl>
        <FormControl maxW={{ base: 'full', sm: '220px' }}>
          <FormLabel fontSize="xs" fontWeight="semibold" color="gray.600" mb={1}>
            Rows shown
          </FormLabel>
          <Select
            value={rowsToShow}
            onChange={(event) => setRowsToShow(Number(event.target.value))}
            size="sm"
            bg="white"
            borderColor="gray.200"
            focusBorderColor="brand.500"
          >
            {rowOptions.map((count) => (
              <option key={count} value={count}>
                {count} rows
              </option>
            ))}
          </Select>
        </FormControl>
      </SimpleGrid>

      <Box mb={4}>
        <Text fontSize="xs" fontWeight="semibold" color="gray.600" mb={2}>
          Visible columns
        </Text>
        <Flex gap={2} wrap="wrap">
          {headers.map((header) => {
            const isVisible = visibleColumns.includes(header);
            return (
              <Button
                key={header}
                size="xs"
                variant={isVisible ? 'solid' : 'outline'}
                colorScheme={isVisible ? 'brand' : 'gray'}
                onClick={() => toggleColumn(header)}
                aria-pressed={isVisible}
              >
                {formatColumnLabel(header)}
              </Button>
            );
          })}
        </Flex>
      </Box>

      <Flex align="center" justify="space-between" py={3} borderTop="1px solid" borderColor="gray.100">
        <Text color="gray.500" fontSize="sm">
          Showing {data.items.length.toLocaleString()} of {data.total.toLocaleString()}
        </Text>
        {isLoading && (
          <Flex align="center" gap={2} color="gray.500" fontSize="sm">
            <Spinner size="xs" />
            <Text>Updating results</Text>
          </Flex>
        )}
      </Flex>

      {error ? (
        <Alert status="error" borderRadius="md">
          <AlertDescription>{error}</AlertDescription>
          <Button size="sm" ml="auto" onClick={reload}>
            Retry
          </Button>
        </Alert>
      ) : (
        <Box overflowX="auto">
          <Table variant="simple" colorScheme="gray" size="sm">
            <Thead>
              <Tr>
                {visibleColumns.filter((column) => headers.includes(column)).map((header) => (
                  <Th key={header} color="gray.500" bg="gray.50" borderColor="gray.100">
                    {formatColumnLabel(header)}
                  </Th>
                ))}
                <Th color="gray.500" bg="gray.50" borderColor="gray.100">
                  Map
                </Th>
              </Tr>
            </Thead>
            <Tbody>
              {data.items.length > 0 ? (
                data.items.map((item, index) => {
                  const mapPoint = toMapPoint(item);
                  return (
                    <Tr
                      key={`${item.CCNumber ?? index}-${index}`}
                      bg={String(item.CCNumber) === selectedCrimeId ? 'blue.50' : undefined}
                      _hover={{ bg: 'gray.50' }}
                    >
                      {visibleColumns
                        .filter((column) => headers.includes(column))
                        .map((column) => (
                          <Td key={column} color="gray.700" borderColor="gray.100">
                            {item[column]}
                          </Td>
                        ))}
                      <Td borderColor="gray.100">
                        <Button
                          size="xs"
                          variant="outline"
                          colorScheme="blue"
                          isDisabled={!mapPoint}
                          aria-label={`Show ${item.Description || 'crime'} on map`}
                          onClick={() => mapPoint && onSelectCrime(mapPoint)}
                        >
                          View on map
                        </Button>
                      </Td>
                    </Tr>
                  );
                })
              ) : (
                <Tr>
                  <Td colSpan={Math.max(visibleColumns.length, 1) + 1} py={10} textAlign="center">
                    <Text color="gray.600">
                      {isLoading ? 'Loading crime records…' : 'No crime records found'}
                    </Text>
                  </Td>
                </Tr>
              )}
            </Tbody>
          </Table>
        </Box>
      )}
    </Box>
  );
};

export default CrimeDataTable;
