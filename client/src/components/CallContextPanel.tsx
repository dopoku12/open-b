import {
  Alert,
  AlertDescription,
  Badge,
  Box,
  Button,
  Flex,
  Spinner,
  Table,
  Tbody,
  Td,
  Text,
  Th,
  Thead,
  Tr,
} from '@chakra-ui/react';

import type { CallContextResponse, CrimeMapPoint } from '../Types/Gettypes';
import { apiUrl, useGet } from '../hooks/useGet';

type Props = {
  crime: CrimeMapPoint;
};

const EMPTY_CONTEXT: CallContextResponse = {
  items: [],
  total: 0,
  limit: 20,
  neighborhood: '',
  date: '',
};

const CallContextPanel = ({ crime }: Props) => {
  const params = new URLSearchParams({
    neighborhood: crime.Neighborhood,
    date: crime.CrimeDate,
    limit: '20',
  });
  const { data, isLoading, error, reload } = useGet<CallContextResponse>(
    `${apiUrl('calls/context')}?${params.toString()}`,
    EMPTY_CONTEXT,
  );

  return (
    <Box
      bg="white"
      p={{ base: 4, md: 6 }}
      borderRadius="2xl"
      border="1px solid"
      borderColor="gray.100"
      boxShadow="sm"
      mt={6}
    >
      <Flex justify="space-between" align="center" gap={3} wrap="wrap" mb={2}>
        <Text as="h2" fontSize="lg" fontWeight="semibold" color="gray.800">
          911 activity for context
        </Text>
        <Badge colorScheme="orange" variant="subtle">
          Not confirmed incident matches
        </Badge>
      </Flex>
      <Text color="gray.600" fontSize="sm" mb={4}>
        Calls in {crime.Neighborhood} on {crime.CrimeDate} (UTC). These feeds have no shared
        incident ID or call coordinates, so this is neighborhood-and-date context only.
      </Text>

      {error ? (
        <Alert status="error" borderRadius="md">
          <AlertDescription>{error}</AlertDescription>
          <Button size="sm" ml="auto" onClick={reload}>
            Retry
          </Button>
        </Alert>
      ) : (
        <>
          <Flex align="center" justify="space-between" py={3} borderTop="1px solid" borderColor="gray.100">
            <Text color="gray.600" fontSize="sm">
              {isLoading
                ? 'Finding calls in this area and date…'
                : `Showing ${data.items.length.toLocaleString()} of ${data.total.toLocaleString()} calls in this area and date`}
            </Text>
            {isLoading && <Spinner size="xs" color="brand.600" />}
          </Flex>
          <Box overflowX="auto">
            <Table size="sm">
              <Thead>
                <Tr>
                  <Th>Date and time (UTC)</Th>
                  <Th>Priority</Th>
                  <Th>Description</Th>
                  <Th>Reported location</Th>
                </Tr>
              </Thead>
              <Tbody>
                {data.items.length > 0 && !isLoading ? (
                  data.items.map((item, index) => (
                    <Tr key={`${item.callDateTime}-${index}`}>
                      <Td>{item.callDateTime}</Td>
                      <Td>{item.priority}</Td>
                      <Td>{item.description}</Td>
                      <Td>{item.location}</Td>
                    </Tr>
                  ))
                ) : (
                  <Tr>
                    <Td colSpan={4} textAlign="center" py={8} color="gray.600">
                      {isLoading ? 'Loading contextual calls…' : 'No calls found for this area and date.'}
                    </Td>
                  </Tr>
                )}
              </Tbody>
            </Table>
          </Box>
        </>
      )}
    </Box>
  );
};

export default CallContextPanel;
