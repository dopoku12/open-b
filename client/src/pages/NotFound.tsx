import { Box, Button, Heading, Text } from '@chakra-ui/react';
import { Link } from 'react-router-dom';

const NotFound = () => {
  return (
    <Box
      as="main"
      display="flex"
      alignItems="center"
      justifyContent="center"
      minH="60vh"
      px={{ base: 0, md: 6 }}
      py={10}
    >
      <Box
        w="full"
        maxW="xl"
        bg="white"
        border="1px solid"
        borderColor="gray.200"
        borderRadius="2xl"
        boxShadow="sm"
        p={{ base: 6, md: 10 }}
      >
        <Text
          color="brand.700"
          fontSize="xs"
          fontWeight="bold"
          letterSpacing="0.14em"
          textTransform="uppercase"
          mb={3}
        >
          404 · Page not found
        </Text>
        <Heading as="h1" size="xl" color="gray.800" mb={3}>
          We couldn’t find that page.
        </Heading>
        <Text color="gray.600" mb={7} lineHeight="tall">
          The address may be outdated, or the page may have moved. Head back to the dashboard to
          continue exploring Baltimore’s public safety data.
        </Text>
        <Button as={Link} to="/" colorScheme="brand" size="md">
          Back to dashboard
        </Button>
      </Box>
    </Box>
  );
};

export default NotFound;
