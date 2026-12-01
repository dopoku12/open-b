import {
  Alert,
  AlertDescription,
  AlertIcon,
  AlertTitle,
  Box,
  Button,
  Spinner,
} from '@chakra-ui/react';

import { Outlet } from 'react-router-dom';
import Nav from '../components/Nav';
type Props = {
  isLoading: boolean;
  error: string | null;
  reload: () => void;
};

const Home = ({ isLoading, error, reload }: Props) => {
  return (
    <Box bg="#f6f4ef" color="#243330" minH="100vh" p={5}>
      {isLoading ? (
        <Box display="flex" justifyContent="center" alignItems="center" minH="100vh">
          <Spinner size="xl" color="brand.600" />
        </Box>
      ) : error ? (
        <Box maxW="xl" mx="auto" mt={{ base: 10, md: 20 }}>
          <Alert
            status="error"
            variant="left-accent"
            flexDirection="column"
            alignItems="flex-start"
            gap={3}
            p={6}
            borderRadius="xl"
            bg="white"
          >
            <AlertIcon />
            <AlertTitle>Dashboard data is unavailable</AlertTitle>
            <AlertDescription>{error}</AlertDescription>
            <Button colorScheme="brand" variant="outline" onClick={reload}>
              Try again
            </Button>
          </Alert>
        </Box>
      ) : (
        <>
          <Nav />
          <Outlet />
        </>
      )}
    </Box>
  );
};

export default Home;