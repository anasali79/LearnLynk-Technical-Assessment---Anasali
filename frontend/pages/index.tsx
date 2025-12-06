import { GetServerSideProps } from 'next';

export const getServerSideProps: GetServerSideProps = async () => {
  return {
    redirect: {
      destination: '/dashboard/today',
      permanent: false,
    },
  };
};

export default function Index() {
  // This component will never be rendered because of the server-side redirect.
  return null;
}
