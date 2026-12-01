import {
  Alert,
  AlertDescription,
  Badge,
  Box,
  Button,
  Flex,
  FormControl,
  FormLabel,
  HStack,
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
  useTheme,
} from '@chakra-ui/react';
import { useState } from 'react';
import { FaArrowDown, FaArrowUp, FaTimes } from 'react-icons/fa';

import type { CallHistoryResponse } from '../Types/Gettypes';
import { apiUrl, useGet } from '../hooks/useGet';

type Props = {
  title: string;
};

const rowOptions = [10, 20, 30, 40, 50] as const;
const EMPTY_CALL_PAGE: CallHistoryResponse = {
  items: [],
  total: 0,
  limit: 10,
  filters: { columns: [], years: [], values: [] },
};

const formatColumnLabel = (column: string) =>
  column
    .replace(/([a-z])([A-Z])/g, '$1 $2')
    .replace(/_/g, ' ')
    .replace(/^./, (character) => character.toUpperCase());

export const TableItem = ({ title }: Props) => {
  const [numRows, setNumRows] = useState<number>(10);
  const [selectedColumn, setSelectedColumn] = useState('');
  const [selectedValue, setSelectedValue] = useState('');
  const [selectedYear, setSelectedYear] = useState<number | ''>('');
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('asc');
  const theme = useTheme();

  const params = new URLSearchParams({ limit: String(numRows), sort: sortOrder });
  if (selectedColumn) params.set('field', selectedColumn);
  if (selectedValue) params.set('value', selectedValue);
  if (selectedYear !== '') params.set('year', String(selectedYear));

  const { data, isLoading, error, reload } = useGet<CallHistoryResponse>(
    `${apiUrl('calls')}?${params.toString()}`,
    EMPTY_CALL_PAGE,
  );
  const { items, total, filters } = data;
  const hasActiveFilters = Boolean(selectedColumn || selectedValue || selectedYear !== '');

  const clearFilters = () => {
    setSelectedColumn('');
    setSelectedValue('');
    setSelectedYear('');
  };

  const getRowColor = (priority: string) => {
    switch (priority) {
      case 'High':
        return theme.colors.red[50];
      case 'Medium':
        return theme.colors.orange[50];
      case 'Low':
        return theme.colors.blue[50];
      case 'Non-Emergency':
        return theme.colors.green[50];
      default:
        return 'transparent';
    }
  };

  return (
    <Box
      bg="white"
      p={{ base: 4, md: 6 }}
      borderRadius="2xl"
      border="1px solid"
      borderColor="gray.100"
      boxShadow="sm"
      overflow="hidden"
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
            Refine the records using the filters below.
          </Text>
        </Box>
        <Badge
          colorScheme="brand"
          variant="subtle"
          borderRadius="full"
          px={3}
          py={1}
          fontWeight="medium"
        >
          {total.toLocaleString()} matching calls
        </Badge>
      </Flex>

      <SimpleGrid columns={{ base: 1, sm: 2, xl: 5 }} spacing={3} mb={4}>
        <FormControl>
          <FormLabel fontSize="xs" fontWeight="semibold" color="gray.600" mb={1}>
            Rows shown
          </FormLabel>
          <Select
            value={numRows}
            onChange={(event) => setNumRows(Number(event.target.value))}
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

        <FormControl>
          <FormLabel fontSize="xs" fontWeight="semibold" color="gray.600" mb={1}>
            Filter by
          </FormLabel>
          <Select
            placeholder="Choose a field"
            value={selectedColumn}
            onChange={(event) => {
              setSelectedColumn(event.target.value);
              setSelectedValue('');
            }}
            size="sm"
            bg="white"
            borderColor="gray.200"
            focusBorderColor="brand.500"
          >
            {filters.columns.map((column) => (
              <option key={column} value={column}>
                {formatColumnLabel(column)}
              </option>
            ))}
          </Select>
        </FormControl>

        <FormControl>
          <FormLabel fontSize="xs" fontWeight="semibold" color="gray.600" mb={1}>
            Value
          </FormLabel>
          <Select
            placeholder={selectedColumn ? 'Choose a value' : 'Select a field first'}
            value={selectedValue}
            onChange={(event) => setSelectedValue(event.target.value)}
            size="sm"
            bg="white"
            borderColor="gray.200"
            focusBorderColor="brand.500"
            isDisabled={!selectedColumn || isLoading}
          >
            {filters.values.map((value) => (
              <option key={value} value={value}>
                {value}
              </option>
            ))}
          </Select>
        </FormControl>

        <FormControl>
          <FormLabel fontSize="xs" fontWeight="semibold" color="gray.600" mb={1}>
            Year
          </FormLabel>
          <Select
            placeholder="All years"
            value={selectedYear}
            onChange={(event) =>
              setSelectedYear(event.target.value ? Number(event.target.value) : '')
            }
            size="sm"
            bg="white"
            borderColor="gray.200"
            focusBorderColor="brand.500"
          >
            {filters.years.map((year) => (
              <option key={year} value={year}>
                {year}
              </option>
            ))}
          </Select>
        </FormControl>

        <Button
          alignSelf="end"
          size="sm"
          variant="outline"
          colorScheme="brand"
          leftIcon={<FaTimes />}
          onClick={clearFilters}
          isDisabled={!hasActiveFilters}
          aria-label="Clear all call history filters"
        >
          Clear filters
        </Button>
      </SimpleGrid>

      <Flex
        align="center"
        justify="space-between"
        wrap="wrap"
        gap={2}
        py={3}
        borderTop="1px solid"
        borderColor="gray.100"
      >
        <Text color="gray.500" fontSize="sm">
          Showing {items.length > 0 ? 1 : 0}–{items.length.toLocaleString()} of{' '}
          {total.toLocaleString()}
        </Text>
        {isLoading && (
          <HStack spacing={2} color="gray.500" fontSize="sm">
            <Spinner size="xs" />
            <Text>Updating results</Text>
          </HStack>
        )}
        {hasActiveFilters && (
          <Button size="xs" variant="link" color="brand.700" onClick={clearFilters}>
            Reset filters
          </Button>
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
                {items.length > 0 &&
                  Object.keys(items[0]).map((header) => (
                    <Th key={header} color="gray.500" bg="gray.50" borderColor="gray.100">
                      {formatColumnLabel(header)}
                      {header === 'callDateTime' && (
                        <HStack as="span" display="inline-flex" spacing={1} ml={2}>
                          <Button
                            size="xs"
                            aria-label="Sort oldest calls first"
                            aria-pressed={sortOrder === 'asc'}
                            title="Oldest first"
                            bg={sortOrder === 'asc' ? 'brand.50' : 'transparent'}
                            color={sortOrder === 'asc' ? 'brand.700' : 'gray.500'}
                            _hover={{ bg: 'gray.100' }}
                            onClick={() => setSortOrder('asc')}
                          >
                            <FaArrowUp />
                          </Button>
                          <Button
                            size="xs"
                            aria-label="Sort newest calls first"
                            aria-pressed={sortOrder === 'desc'}
                            title="Newest first"
                            bg={sortOrder === 'desc' ? 'brand.50' : 'transparent'}
                            color={sortOrder === 'desc' ? 'brand.700' : 'gray.500'}
                            _hover={{ bg: 'gray.100' }}
                            onClick={() => setSortOrder('desc')}
                          >
                            <FaArrowDown />
                          </Button>
                        </HStack>
                      )}
                    </Th>
                  ))}
              </Tr>
            </Thead>
            <Tbody>
              {items.length > 0 ? (
                items.map((row, rowIndex) => (
                  <Tr
                    key={`${row.callDateTime}-${rowIndex}`}
                    _hover={{ bg: 'gray.50' }}
                    bg={getRowColor(String(row.priority ?? ''))}
                  >
                    {Object.entries(row).map(([field, value]) => (
                      <Td key={field} color="gray.700" borderColor="gray.100">
                        {field === 'callDateTime'
                          ? new Date(Number(value)).toLocaleDateString()
                          : value}
                      </Td>
                    ))}
                  </Tr>
                ))
              ) : (
                <Tr>
                  <Td colSpan={1} py={10} textAlign="center">
                    <Text color="gray.600" fontWeight="medium">
                      {isLoading ? 'Loading call history…' : 'No calls match these filters'}
                    </Text>
                    {!isLoading && hasActiveFilters && (
                      <Button
                        size="sm"
                        variant="link"
                        color="brand.700"
                        mt={2}
                        onClick={clearFilters}
                      >
                        Clear filters
                      </Button>
                    )}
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
