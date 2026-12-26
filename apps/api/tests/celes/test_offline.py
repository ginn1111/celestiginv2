import socket

import pytest
from pytest_socket import SocketBlockedError


@pytest.mark.filterwarnings("ignore:A test tried to use socket.socket")
def test_tests_cannot_open_network_sockets() -> None:
    """Agent tests run on fake chat models; a live LLM call must fail instead of billing."""
    with pytest.raises(SocketBlockedError):
        socket.socket(socket.AF_INET, socket.SOCK_STREAM)
