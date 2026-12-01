import {
  Badge,
  Box,
  Flex,
  GridItem,
  Heading,
  SimpleGrid,
  Text,
} from '@chakra-ui/react';
import {
  FaExclamationCircle,
  FaExclamationTriangle,
  FaInfoCircle,
  FaPhoneAlt,
  FaRegSmile,
} from 'react-icons/fa';

import { StatCard } from '../components/StatCard';
import { TableItem } from '../components/TableItem';
import PieChart from '../components/PieChart';
import CallDataGraph from '../components/CallDataGraph';
import { Info } from '../components/Info';
import { priorityColors } from '../theme/ThemeProvider';

import type { IconType } from 'react-icons';
import type { CallSummary } from '../Types/Gettypes';

type PriorityPresentation = {
  icon: IconType;
  color: string;
};

const priorityPresentation: Record<string, PriorityPresentation> = {
  High: { icon: FaExclamationCircle, color: priorityColors.high },
  Medium: { icon: FaExclamationTriangle, color: priorityColors.medium },
  Low: { icon: FaInfoCircle, color: priorityColors.low },
  'Non-Emergency': { icon: FaRegSmile, color: priorityColors.nonEmergency },
};

const CallStats = ({ data }: { data: CallSummary }) => {
  const { totalCall, len, graphData } = data;
  const priorities = len.map((priority) => ({
    ...priority,
    ...priorityPresentation[priority.name],
  }));

  return (
    <Box as="main" maxW="1440px" mx="auto" px={{ base: 0, md: 2 }} py={{ base: 6, md: 10 }}>
      <Flex
        align={{ base: 'flex-start', md: 'center' }}
        justify="space-between"
        direction={{ base: 'column', md: 'row' }}
        gap={5}
        mb={8}
      >
        <Box>
          <Text
            color="brand.700"
            fontSize="xs"
            fontWeight="bold"
            letterSpacing="0.14em"
            textTransform="uppercase"
            mb={2}
          >
            Baltimore · Public safety
          </Text>
          <Heading
            size="xl"
            fontSize={{ base: '2xl', md: '3xl' }}
            color="gray.800"
            letterSpacing="-0.03em"
          >
            911 call analytics
          </Heading>
          <Text color="gray.500" mt={2} maxW="2xl">
            A citywide view of emergency calls, priority levels, and call history.
          </Text>
        </Box>
        <Badge
          as="span"
          display="inline-flex"
          alignItems="center"
          gap={2}
          px={3}
          py={2}
          borderRadius="full"
          bg="brand.50"
          color="brand.700"
          fontSize="xs"
          letterSpacing="0.04em"
          flexShrink={0}
        >
          <Box as={FaPhoneAlt} aria-hidden="true" />
          <Text as="span">2013 — 2024</Text>
        </Badge>
      </Flex>

      <SimpleGrid columns={{ base: 1, sm: 2, lg: 5 }} spacing={4} mb={8}>
        <GridItem>
          <StatCard icon={FaPhoneAlt} label="Total calls" value={totalCall} color="brand.700" />
        </GridItem>
        {priorities.map((priority) => (
          <GridItem key={priority.name}>
            <StatCard
              icon={priority.icon}
              label={priority.name}
              value={priority.total}
              color={priority.color}
            />
          </GridItem>
        ))}
      </SimpleGrid>

      <SimpleGrid columns={{ base: 1, lg: 3 }} spacing={5} mb={8} alignItems="stretch">
        <GridItem>
          <Box
            h="full"
            bg="white"
            border="1px solid"
            borderColor="gray.100"
            borderRadius="2xl"
            boxShadow="sm"
            p={{ base: 4, md: 6 }}
          >
            <Heading as="h2" size="sm" color="gray.800" mb={1}>
              Calls by priority
            </Heading>
            <Text color="gray.500" fontSize="sm" mb={4}>
              Share of reported calls
            </Text>
            <PieChart data={priorities} />
          </Box>
        </GridItem>

        <GridItem colSpan={{ base: 1, lg: 2 }}>
          <Box
            h="full"
            bg="white"
            border="1px solid"
            borderColor="gray.100"
            borderRadius="2xl"
            boxShadow="sm"
            p={{ base: 4, md: 6 }}
          >
            <CallDataGraph
              title="911 calls by priority, 2013–2024"
              chartType="area"
              data={graphData}
            />
          </Box>
        </GridItem>
      </SimpleGrid>

      <TableItem title="911 call history" />

      <Text as="footer" textAlign="center" color="gray.400" fontSize="sm" mt={8}>
        Baltimore 911 call data · 2013–2024
      </Text>
      <Info />
    </Box>
  );
};

export default CallStats;
