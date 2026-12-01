import React from 'react';
import { Flex, Icon, Stat, StatLabel, StatNumber } from '@chakra-ui/react';

type Props = {
  icon: React.ElementType;
  label: string;
  value: number;
  color: string;
};

export const StatCard = ({ icon, label, value, color }: Props) => {
  return (
    <Flex
      align="flex-start"
      justify="space-between"
      bg="white"
      border="1px solid"
      borderColor="gray.100"
      borderRadius="2xl"
      boxShadow="sm"
      p={{ base: 4, md: 5 }}
      minH="122px"
      transition="box-shadow 0.2s, transform 0.2s"
      _hover={{ boxShadow: 'md', transform: 'translateY(-2px)' }}
    >
      <Stat>
        <StatLabel color="gray.500" fontSize="sm" fontWeight="medium" mb={2}>
          {label}
        </StatLabel>
        <StatNumber color="gray.800" fontSize="2xl" letterSpacing="-0.03em">
          {value.toLocaleString()}
        </StatNumber>
      </Stat>
      <Flex
        align="center"
        justify="center"
        w={10}
        h={10}
        borderRadius="xl"
        bg="gray.50"
        flexShrink={0}
      >
        <Icon as={icon} boxSize={4} color={color} />
      </Flex>
    </Flex>
  );
};
